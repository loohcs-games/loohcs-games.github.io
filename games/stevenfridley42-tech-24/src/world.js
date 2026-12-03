import { THREE, G, camera, input, Batch, Colliders, sign, rng, clamp, damp, angDamp, renderer, relock, detailed, skyEnvironment } from './core.js';
import { handModel, Inv, WEAPONS } from './weapons.js';
import { legsGait } from './actors.js';
import { makeHuman, animHuman, gait, aimPose, handsUp, kneelCuffed, makeCar, makeCarInterior, spinWheels, charLook, SKINS, HAIRC, COATS, TIES } from './actors.js';
import { $, toast, award, hud, cine, refreshStat, keycaps, choose, fade as fadeIn, info as infoCard } from './ui.js';
import { sfx } from './audio.js';
import { stepCar, CarFx, TUNE } from './vehicle.js';
import { Guide, onWalk } from './guide.js';
import { Decor } from './decor.js';
import { Crowd } from './crowd.js';

const P = 80, HB = 32, N = 8, LANE = 4;
const blockC = i => (i - 3.5) * P, nodeC = a => (a - 4) * P;
const BOUND = 334;
export const scene = new THREE.Scene();
const cityCol = new Colliders();
let col = cityCol, zone = null;
const SKY = '#ffc796';
scene.fog = new THREE.Fog(SKY, 110, 520);

export const LOC = {
  office: { b: [3, 3], name: 'FBIハーロウ支局' },
  meridian: { b: [6, 1], name: 'メリディアン・システムズ' },
  diner: { b: [1, 2], name: 'ルビーズ・ダイナー' },
  hall: { b: [4, 6], name: 'ハーロウ市庁舎' },
  arcade: { b: [1, 6], name: 'ゲームセンター ネオン' },
  docks: { b: [7, 7], name: '第9埠頭' },
  bank: { b: [4, 2], name: 'ハーロウ第一銀行' },
  home: { b: [2, 6], name: 'マーシュ博士の家' },
  motel: { b: [6, 6], name: 'スターライト・モーテル' },
  gun: { b: [2, 2], name: 'サルの銃砲店' },
};
const DOOR_Z = { office: 19.4, meridian: 6.2, hall: 12.15 };
for (const [k, l] of Object.entries(LOC)) { l.x = blockC(l.b[0]); l.doorZ = blockC(l.b[1]) + (DOOR_Z[k] ?? 13.2); l.z = l.doorZ + 1.35; l.key = k; }
const PARKS = new Set(['2,4', '5,3', '0,0', '6,5', '3,0', '0,4']);

function buildSky() {
  const g = new THREE.SphereGeometry(1100, 24, 12), p = g.attributes.position, c = new Float32Array(p.count * 3);
  const top = new THREE.Color('#6d86c4'), mid = new THREE.Color('#f2b6a4'), low = new THREE.Color(SKY), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = clamp(p.getY(i) / 1100, 0, 1);
    if (h < .22) t.copy(low).lerp(mid, h / .22); else t.copy(mid).lerp(top, (h - .22) / .6);
    c.set([t.r, t.g, t.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const skyM = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, color: new THREE.Color().setScalar(.74) }));
  scene.add(skyM); skyEnvironment(scene, skyM, .42);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(70, 24), new THREE.MeshBasicMaterial({ color: '#fff0c4', fog: false, transparent: true, opacity: .9, toneMapped: false }));
  sun.position.set(-640, 230, -700); sun.lookAt(0, 0, 0); scene.add(sun);
  // Big soft glow around the low sun
  const gc = document.createElement('canvas'); gc.width = gc.height = 256; const gx = gc.getContext('2d');
  const gr = gx.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,230,170,.95)'); gr.addColorStop(.25, 'rgba(255,170,110,.45)'); gr.addColorStop(1, 'rgba(255,120,120,0)');
  gx.fillStyle = gr; gx.fillRect(0, 0, 256, 256);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  glow.position.copy(sun.position).multiplyScalar(.98); glow.scale.setScalar(620); scene.add(glow);
}

function tree(b, x, z, r, s = 1) {
  const greens = ['#6f9440', '#83a548', '#55803f', '#a4ad4c', '#c49a3f'];
  const c = greens[Math.floor(r() * greens.length)], h = (2.1 + r() * 1.5) * s;
  b.geo(new THREE.CylinderGeometry(.17 * s, .3 * s, h, 5), '#5a4530', x, h / 2, z);
  const n = 2 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) {
    b.geo(new THREE.IcosahedronGeometry((2 + r() * 1.1) * s, 1), i ? c : '#5f873d',
      x + (r() - .5) * 2 * s, h + 1 + i * 1.05 * s, z + (r() - .5) * 2 * s, 1, .86, 1, r(), r(), 0);
  }
}

const mixW = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const WALLS = ['#a65a3f', '#c58f5e', '#d6bd8c', '#7f4e3a', '#66857c', '#b77a4d', '#d4c8ad', '#8f6c50'];
function building(b, x, z, w, d, h, wall, r, f = -1) {
  b.base(x, 0, z, w, h, d, wall);
  b.base(x, h, z, w + .5, .42, d + .5, '#d9caa8');
  b.base(x + (r() - .5) * w * .4, h + .42, z + (r() - .5) * d * .4, 3.2, 1.6, 2.6, '#79746a');
  const floors = Math.max(1, Math.floor((h - 3.8) / 3.5));
  const glass = r() > .5 ? '#3c5a68' : '#31474f', sill = mixW(wall, '#efe6d2', .45), head = mixW(wall, '#1d1712', .28), frame = '#2a2622';
  for (let f = 0; f < floors; f++) {
    const y = 5.2 + f * 3.5;
    b.box(x, y, z + d / 2, w - .9, 1.75, .1, glass); b.box(x, y, z - d / 2, w - .9, 1.75, .1, glass);
    b.box(x + w / 2, y, z, .1, 1.75, d - .9, glass); b.box(x - w / 2, y, z, .1, 1.75, d - .9, glass);
    // Stone sill below and a shadowed head above each row, so the glass reads as set back into the wall
    for (const s of [-1, 1]) {
      b.box(x, y - .95, z + s * (d / 2 + .1), w - .5, .12, .26, sill); b.box(x, y + .96, z + s * (d / 2 + .06), w - .7, .16, .14, head);
      b.box(x + s * (w / 2 + .1), y - .95, z, .26, .12, d - .5, sill); b.box(x + s * (w / 2 + .06), y + .96, z, .14, .16, d - .7, head);
      // Thin window frames splitting each bay in two
      for (let px = -w / 2 + 3.65; px < w / 2 - 1; px += 3.3) b.box(x + px, y, z + s * (d / 2 + .06), .07, 1.75, .06, frame);
      for (let pz = -d / 2 + 3.65; pz < d / 2 - 1; pz += 3.3) b.box(x + s * (w / 2 + .06), y, z + pz, .06, 1.75, .07, frame);
    }
  }
  // Roof clutter: air conditioners, vents and an antenna
  const nAc = Math.floor(r() * 4);
  for (let k = 0; k < nAc; k++) {
    const ax = x + (r() - .5) * (w - 4), az = z + (r() - .5) * (d - 4);
    if (r() < .6) { b.base(ax, h + .42, az, 1.6, .9, 1.1, '#8d877b'); b.base(ax, h + 1.32, az, 1.2, .06, .8, '#5d5850'); }
    else b.geo(new THREE.CylinderGeometry(.22, .22, 1.3, 8), '#6f6a62', ax, h + 1.07, az);
  }
  if (h > 20 && r() < .3) { const ax = x + (r() - .5) * (w - 6), az = z + (r() - .5) * (d - 6); b.base(ax, h + .42, az, .08, 5.5, .08, '#2b2826'); b.base(ax, h + 4.2, az, 1.6, .05, .05, '#2b2826'); b.base(ax, h + 3.2, az, 1.1, .05, .05, '#2b2826'); }
  if (floors) {
    const hh = floors * 3.5, cy = 3.45 + hh / 2;
    for (let px = -w / 2 + 2; px < w / 2 - 1; px += 3.3) { b.box(x + px, cy, z + d / 2 + .08, .42, hh, .16, wall); b.box(x + px, cy, z - d / 2 - .08, .42, hh, .16, wall); }
    for (let pz = -d / 2 + 2; pz < d / 2 - 1; pz += 3.3) { b.box(x + w / 2 + .08, cy, z + pz, .16, hh, .42, wall); b.box(x - w / 2 - .08, cy, z + pz, .16, hh, .42, wall); }
  }
  // Shopfront
  const aw = ['#b9402f', '#2f7470', '#d39a35', '#f0e4c8'][Math.floor(r() * 4)];
  b.base(x, .5, z + f * (d / 2 + .06), w - 1.5, 2.4, .1, '#29383d');
  b.base(x, 3, z + f * (d / 2 + .65), w - 1, .22, 1.35, aw);
  for (let q = -w / 2 + 1; q < w / 2 - 1; q += 1.3) b.base(x + q, 2.92, z + f * (d / 2 + 1.3), .65, .16, .05, aw === '#f0e4c8' ? '#b9402f' : '#f0e4c8');
  b.base(x, 0, z + f * (d / 2 + .06), w - .8, .5, .14, '#50463a');
  col.add(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, h);
  Decor.dress(b, x, z, w, d, h, wall, r, f);
}

function lamp(b, x, z, dir) {
  b.base(x, 0, z, .16, 5.6, .16, '#39362f');
  b.base(x + dir * .65, 5.5, z, 1.4, .1, .1, '#39362f');
  b.base(x + dir * 1.25, 5.33, z, .55, .16, .25, '#f4e6b7');
  Decor.bulb(x + dir * 1.25, 5.22, z);
  col.add(x - .1, z - .1, x + .1, z + .1, 0, 5);
}

const FACADE = {
  bank(b, g, cx, cz, pad, r) {
    b.base(cx, 0, cz + 1, 40, 13, 24, '#d8cfb8'); b.base(cx, 13, cz + 1, 42, .8, 26, '#bfb498');
    for (let x = -16; x <= 16; x += 5.3) if (Math.abs(x) > 2) b.geo(new THREE.CylinderGeometry(.55, .65, 10.4, 8), '#efe7d3', cx + x, 5.4, cz + 13.7);
    b.base(cx, 10.6, cz + 13.6, 38, 1.5, 1.6, '#d9cfb6'); b.base(cx, .08, cz + 14.2, 38, .12, 2.6, '#cfc6ae');
    pad(-20, -11, 20, 13);
    g.add(sign('FIRST BANK OF HARLOW', cx, 11.35, cz + 14.45, 0, 20, 1.1, { bg: '#d9cfb6', fg: '#26384a', w: 1024, font: '700 56px Georgia,serif' }));
    building(b, cx - 13, cz - 22, 22, 13, 15, WALLS[3], r); building(b, cx + 13, cz - 22, 22, 13, 19, WALLS[6], r);
  },
  home(b, g, cx, cz, pad, r) {
    b.base(cx, 0, cz + 3, 20, 7, 20, '#b77a4d'); b.geo(new THREE.ConeGeometry(15.5, 4.2, 4).rotateY(Math.PI / 4), '#5f3f30', cx, 9.1, cz + 3);
    for (const x of [-6, 6]) { b.base(cx + x, 3.9, cz + 13.05, 2.3, 1.7, .08, '#ffdca0'); b.base(cx + x, 1, cz + 13.05, 2.3, 1.5, .08, '#3c5a68'); }
    b.base(cx, 2.8, cz + 14.3, 4.4, .16, 2.8, '#efe6d2'); for (const x of [-2, 2]) b.base(cx + x, 0, cz + 15.5, .14, 2.8, .14, '#efe6d2');
    for (const x of [-9, -6, -3, 3, 6, 9]) b.base(cx + x, .18, cz + 24, .12, .9, .08, '#efe6d2');
    b.base(cx - 6, .95, cz + 24, 7.8, .08, .05, '#efe6d2'); b.base(cx + 6, .95, cz + 24, 7.8, .08, .05, '#efe6d2');
    b.base(cx, .18, cz + 19, 30, .05, 11, '#7f9b49'); b.base(cx, .23, cz + 19, 2.6, .03, 11, '#c9b98e');
    pad(-10, -7, 10, 13);
    building(b, cx - 19, cz - 13, 13, 22, 13, WALLS[1], r); building(b, cx + 19, cz - 13, 13, 22, 11, WALLS[7], r);
  },
  motel(b, g, cx, cz, pad, r) {
    b.base(cx, 0, cz + 3, 46, 3.4, 20, '#d9b98a'); b.base(cx, 3.4, cz + 3, 47, .3, 21, '#8c3f30');
    for (let i = -3; i <= 3; i++) { const x = cx + i * 6.4; if (i) { b.base(x, .05, cz + 13.05, 1.4, 2.5, .08, ['#2f7470', '#b9402f', '#d39a35'][Math.abs(i) % 3]); } b.base(x + 2.3, 1.1, cz + 13.05, 1.9, 1.2, .08, i % 2 ? '#ffdca0' : '#3c5a68'); }
    b.base(cx + 21, 0, cz + 18, .4, 10, .4, '#39362f');
    pad(-23, -7, 23, 13);
    g.add(sign('STARLIGHT MOTEL', cx + 21, 10.5, cz + 18.25, 0, 11, 2.6, { bg: '#16324a', fg: '#ff8a3c' }));
    g.add(sign('ROOM 6', cx, 2.95, cz + 13.1, 0, 2, .4, { bg: '#2d2b27', font: '700 72px Arial' }));
    building(b, cx - 13, cz - 19, 24, 15, 12, WALLS[5], r); building(b, cx + 14, cz - 19, 22, 15, 16, WALLS[2], r);
  },
  gun(b, g, cx, cz, pad, r) {
    b.base(cx, 0, cz + 3, 28, 6.4, 20, '#55483a'); b.base(cx, 1, cz + 13.06, 25, 2.5, .08, '#27383c');
    for (let x = -11; x <= 11; x += 1.1) b.base(cx + x, .9, cz + 13.14, .07, 2.8, .06, '#1b1a18');
    b.base(cx, 3.8, cz + 13.6, 29, .34, 1.3, '#7d2820');
    pad(-14, -7, 14, 13);
    g.add(sign("SAL'S GUNS & AMMO", cx, 5.2, cz + 13.12, 0, 15, 1.9, { bg: '#1f2a22', fg: '#e9c455' }));
    building(b, cx - 13, cz - 19, 25, 18, 16, WALLS[0], r); building(b, cx + 14, cz - 19, 21, 18, 12, WALLS[2], r);
  },
};
function landmark(key, b, group, cx, cz, r) {
  const pad = (x0, z0, x1, z1, y = 0, h = 12) => col.add(cx + x0, cz + z0, cx + x1, cz + z1, y, h);
  if (FACADE[key]) FACADE[key](b, group, cx, cz, pad, r);
  else if (key === 'office') {
    b.base(cx, 0, cz - 2, 46, 8, 42, '#b8ad97'); b.base(cx, 8, cz - 2, 34, 34, 31, '#c9bea6');
    for (let x = -15; x <= 15; x += 2.5) b.base(cx + x, 8, cz + 13.8, .7, 34, 1.2, '#9e9480');
    for (let y = 10; y < 42; y += 3.4) b.base(cx, y, cz + 13.72, 33, 1.5, .1, '#334951');
    b.base(cx, 5.8, cz + 21, 18, .6, 5, '#7f7666');
    for (const s of [-8, 8]) b.base(cx + s, 0, cz + 22.8, .5, 5.8, .5, '#7f7666');
    b.base(cx, .3, cz + 19.4, 7, 3.7, .2, '#28393f');
    for (const s of [-1, 1]) {
      b.base(cx + s * 13, 0, cz + 27, .14, 10, .14, '#d9d4c5');
      b.base(cx + s * 13 + .85, 8.6, cz + 27, 1.6, 1, .04, s < 0 ? '#2b4b78' : '#b83a2f');
    }
    pad(-23, -23, 23, 19);
    group.add(sign('FEDERAL BUREAU OF INVESTIGATION', cx, 7.15, cz + 19.15, 0, 22, 1.25, { bg: '#2d2b27', w: 1024, font: '700 54px Georgia,serif' }));
  } else if (key === 'meridian') {
    b.base(cx, 0, cz - 8, 50, 11, 28, '#d7d3c4');
    for (let y = 1; y < 10.5; y += 3.3) b.base(cx, y, cz + 6.06, 48, 2.2, .1, '#4f7c86');
    for (let x = -24; x <= 24; x += 4) b.base(cx + x, 0, cz + 6.1, .3, 11, .18, '#efeade');
    b.base(cx, 0, cz + 20, 52, .05, 21, '#4b4944');
    for (let x = -22; x <= 22; x += 6) b.base(cx + x, .06, cz + 16, .15, .02, 8, '#e8dfc2');
    pad(-25, -22, 25, 6);
    group.add(sign('MERIDIAN SYSTEMS', cx, 12.5, cz + 6.2, 0, 26, 3.2, { bg: '#21404a' }));
    b.base(cx + 8, .06, cz + 25, .42, .02, 8, '#17140f', .25); b.base(cx + 10, .06, cz + 25, .42, .02, 8, '#17140f', .25);
    b.base(cx - 12, 1, cz + 6.35, .35, .5, .12, '#d19b31');
  } else if (key === 'diner') {
    b.base(cx, 0, cz + 5, 30, 5, 16, '#d8cba9');
    b.base(cx, 1.1, cz + 13.06, 27, 2.5, .1, '#3d6068');
    b.base(cx, 3.9, cz + 13.5, 31, .5, 1.2, '#be3e30');
    b.base(cx, 0, cz + 13.08, 29, 1, .14, '#be3e30');
    b.base(cx, 5, cz + 5, 31, .4, 17, '#7e3a2e');
    pad(-15, -3, 15, 13);
    group.add(sign("RUBY'S DINER", cx, 6.6, cz + 12.9, 0, 15, 3, { bg: '#b83a2c' }));
    building(b, cx - 12, cz - 16, 26, 20, 16, WALLS[0], r); building(b, cx + 14, cz - 16, 22, 20, 12, WALLS[2], r);
  } else if (key === 'hall') {
    b.base(cx, 0, cz - 3, 48, 15, 30, '#e1d6bc'); b.base(cx, 15, cz - 3, 50, 1, 32, '#c9bda0');
    for (let i = 0; i < 4; i++) b.base(cx, (3 - i) * .28, cz + 13.2 + i * 1.3, 34, .3, 1.3, '#d6ccb4');
    for (let x = -15; x <= 15; x += 3.75) if (Math.abs(x) > 1) b.geo(new THREE.CylinderGeometry(.62, .72, 11, 8), '#efe6d0', cx + x, 6.6, cz + 14);
    b.base(cx, 12.1, cz + 14, 34, 1.3, 2, '#d9cdb1');
    b.geo(new THREE.ConeGeometry(25, 4.5, 4).rotateY(Math.PI / 4), '#d4c7aa', cx, 15.4, cz + 14, 1, 1, .1);
    b.geo(new THREE.CylinderGeometry(8, 9, 5, 12), '#d9ceb3', cx, 18.5, cz - 3);
    b.geo(new THREE.SphereGeometry(8, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#587f76', cx, 21, cz - 3);
    pad(-25, -19, 25, 12);
    group.add(sign('CITY HALL', cx, 12.75, cz + 15.05, 0, 10, 1.05, { bg: '#d9cdb1', fg: '#3a3026', font: '700 72px Georgia,serif' }));
  } else if (key === 'arcade') {
    b.base(cx, 0, cz + 3, 34, 7, 20, '#3a3347');
    b.base(cx, .8, cz + 13.06, 30, 3.4, .1, '#274f70');
    b.base(cx, 4.4, cz + 13.45, 35, .32, 1.2, '#e24f7f');
    for (let x = -12; x <= 12; x += 4) b.base(cx + x, .2, cz + 12.5, 1.4, 2.6, 1, ['#d93f6d', '#35a0b5', '#e7b23c'][Math.abs(x / 4) % 3]);
    pad(-17, -7, 17, 13);
    group.add(sign('NEON ARCADE', cx, 5.8, cz + 13.15, 0, 16, 2.5, { bg: '#2c1c3e', fg: '#ff74a7' }));
    building(b, cx - 12, cz - 19, 28, 18, 18, WALLS[3], r); building(b, cx + 15, cz - 19, 20, 18, 11, WALLS[4], r);
  } else if (key === 'docks') {
    b.base(cx, 0, cz - 4, 48, 11, 34, '#6b7c78');
    for (let x = -22; x <= 22; x += 2.2) b.base(cx + x, 0, cz + 13.05, .32, 11, .16, '#566762');
    b.geo(new THREE.CylinderGeometry(.1, 34, 3.2, 4).rotateY(Math.PI / 4), '#5a4f45', cx, 12.5, cz - 4, 1, 1, .72);
    b.base(cx, 0, cz + 13.12, 10, 6, .1, '#2f3a3a');
    pad(-24, -21, 24, 13);
    group.add(sign('PIER 9', cx, 8, cz + 13.25, 0, 11, 2.7, { bg: '#2f3a3a' }));
    const cc = ['#b85236', '#37696b', '#c8963d'];
    for (let i = 0; i < 3; i++) { const x = cx - 23 + i * 7.3; b.base(x, 0, cz + 22, 6.6, 2.7, 2.6, cc[i]); pad(x - cx - 3.3, 20.7, x - cx + 3.3, 23.3, 0, 3); }
  }
}

function buildCity() {
  buildSky();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), detailed(new THREE.MeshStandardMaterial({ color: '#809348', roughness: .95 }), -1));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -.05; ground.receiveShadow = true; scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(2 * (nodeC(8) + 9), 2 * (nodeC(8) + 9)), detailed(new THREE.MeshStandardMaterial({ color: '#4d4a45', roughness: .9 }), -1));
  road.rotation.x = -Math.PI / 2; road.receiveShadow = true; scene.add(road);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(600, 2400), new THREE.MeshStandardMaterial({ color: '#3f727a', roughness: .12, metalness: .35 }));
  water.rotation.x = -Math.PI / 2; water.position.set(640, .02, 0); scene.add(water);

  const group = new THREE.Group(); scene.add(group);
  const lmAt = {}; for (const [k, l] of Object.entries(LOC)) lmAt[l.b.join()] = k;
  const R = rng(1984);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const b = new Batch(), cx = blockC(i), cz = blockC(j), key = `${i},${j}`;
    const park = PARKS.has(key);
    b.base(cx, 0, cz, HB * 2, .18, HB * 2, '#bdb299');
    if (park) {
      b.base(cx, .18, cz, HB * 2 - 5, .05, HB * 2 - 5, '#7f9b49');
      b.base(cx, .23, cz, 3, .03, HB * 2 - 5, '#c9b98e'); b.base(cx, .23, cz, HB * 2 - 5, .03, 3, '#c9b98e');
      for (let t = 0; t < 22; t++) {
        const x = cx + (R() - .5) * 52, z = cz + (R() - .5) * 52;
        if (Math.abs(x - cx) < 3 || Math.abs(z - cz) < 3) continue;
        tree(b, x, z, R, 1 + R() * .55); col.add(x - .35, z - .35, x + .35, z + .35, 0, 4);
      }
    } else if (lmAt[key]) landmark(lmAt[key], b, group, cx, cz, R);
    else {
      const cols = R() > .3 ? 2 : 1;
      for (let a = 0; a < cols; a++) for (let c = 0; c < 2; c++) {
        const w = cols === 2 ? 24.5 : 51, d = 24.5, x = cx + (cols === 2 ? (a ? 13 : -13) : 0), z = cz + (c ? 13 : -13);
        const central = 1 - (Math.abs(i - 3.5) + Math.abs(j - 3.5)) / 7;
        building(b, x, z, w, d, 9 + Math.floor(R() * 5) * 3.5 + central * 24 * R(), WALLS[Math.floor(R() * WALLS.length)], R, c ? 1 : -1);
      }
    }
    // Street trees and lamps
    if (!lmAt[key]) for (const s of [-1, 1]) tree(b, cx + s * 18, cz + HB - 1.5, R, .72);
    lamp(b, cx - HB + 1, cz + HB - 1, -1); lamp(b, cx + HB - 1, cz - HB + 1, 1);
    // Road markings
    for (let d = -24; d <= 24; d += 8) {
      b.base(cx + d, .012, cz + HB + 8, 3.4, .012, .24, '#e7d9a9');
      b.base(cx + HB + 8, .012, cz + d, .24, .012, 3.4, '#e7d9a9');
    }
    for (let c = -5; c <= 5; c += 2) {
      b.base(cx + HB + 2, .012, cz + HB + 8 + c, 2.4, .012, 1, '#ddd6c4');
      b.base(cx + HB + 8 + c, .012, cz + HB + 2, 1, .012, 2.4, '#ddd6c4');
    }
    Decor.furniture(b, cx, cz, R, col, !!lmAt[key], park);
    group.add(b.build());
  }
  Decor.finish(scene, nodeC, N);
  {
    const bb = new Batch(), E = BOUND + 1.2;
    for (let t = -E; t <= E; t += 2.4) for (const [x, z, r] of [[t, -E, 0], [t, E, 0], [-E, t, Math.PI / 2], [E, t, Math.PI / 2]]) {
      const k = Math.round((t + E) / 2.4) % 2;
      bb.base(x, 0, z, .14, .9, .14, '#3a3a38', r); bb.base(x, .78, z, 2.3, .26, .1, k ? '#d8d0ba' : '#b8302a', r);
    }
    scene.add(bb.build({ cast: false }));
    for (let t = -E + 40; t < E; t += 120) for (const [x, z, r] of [[t, -E + .2, 0], [t, E - .2, Math.PI], [-E + .2, t, Math.PI / 2], [E - .2, t, -Math.PI / 2]]) scene.add(sign('この先 立入禁止', x, 1.7, z, r, 3.2, .7, { bg: '#b8302a', fg: '#fff6e0' }));
  }
  // Rolling hills on the horizon
  const h = new Batch(), r2 = rng(9);
  for (let i = 0; i < 44; i++) {
    const a = i / 44 * Math.PI * 2, d = 520 + r2() * 70, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (x > 330) continue;
    h.geo(new THREE.IcosahedronGeometry(80 + r2() * 50, 1), r2() > .5 ? '#789052' : '#94a35d', x, -15, z, 1.2, .42 + r2() * .35, 1);
  }
  const hills = h.build({ cast: false, receive: false }); scene.add(hills);

  const hemi = new THREE.HemisphereLight('#d4d4f0', '#a8865f', 1.45); scene.add(hemi);
  sunLight = new THREE.DirectionalLight('#ffbc80', 4.4);
  sunLight.castShadow = true; sunLight.shadow.mapSize.set(2048, 2048);
  Object.assign(sunLight.shadow.camera, { left: -58, right: 58, top: 58, bottom: -58, near: 20, far: 320 });
  sunLight.shadow.bias = -.0006; sunLight.shadow.normalBias = .09;
  sunLight.position.set(-95, 118, -35); sunLight.target.position.set(0, 0, 70);
  scene.add(sunLight, sunLight.target);
}
let sunLight;
// Axes of the sun's shadow camera (its direction never changes)
const SUN_F = new THREE.Vector3(95, -118, 105).normalize(), SUN_R = new THREE.Vector3().crossVectors(SUN_F, new THREE.Vector3(0, 1, 0)).normalize(), SUN_U = new THREE.Vector3().crossVectors(SUN_R, SUN_F);

// Player + vehicle
const P1 = { x: LOC.office.x + 3, z: LOC.office.z + 2, yaw: Math.PI, inCar: false, vx: 0, vz: 0, y: .18, vy: 0, grounded: true, phase: 0, move: 0, run: 0, side: 0, look: 0, air: 0, land: 0, mesh: null, enter: null };
const car = { x: LOC.office.x + 10, z: LOC.office.z + 8.5, yaw: Math.PI / 2, vx: 0, vz: 0, v: 0, vl: 0, steer: 0, yawRate: 0, pitch: 0, roll: 0, y: 0, mesh: null, inner: null, view: false, wantExit: false, exitThen: null, slip: 0 };
const cam = { yaw: Math.PI, pitch: .2, x: 0, y: 4, z: 0, fx: 0, fy: 1.5, fz: 0, boom: 5, idle: 9, shake: 0, inYaw: 0 };
let beam, ring, target = null, arriveCb = null, interactLabel = '';
const traffic = [];
let incident = null, offer = null, incTimer = 40, tail = null;
const stopped = [];
const CARCOL = ['#a9543a', '#c9a860', '#6e8e8d', '#d7cfb8', '#50656f', '#8b6c3e', '#7a3c31', '#4f6e4a'];
const tut = { walked: 0, looked: 0, ran: 0, jumped: 0, drove: 0, driven: 0, drifted: 0, mapped: 0, filed: 0, viewed: 0, inv: 0 };

function neighbors(n) { return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(d => [n[0] + d[0], n[1] + d[1]]).filter(m => m[0] >= 0 && m[0] <= N && m[1] >= 0 && m[1] <= N); }
function spawnTraffic(color, type, v) {
  const a = [Math.floor(Math.random() * (N + 1)), Math.floor(Math.random() * (N + 1))], ns = neighbors(a), b = ns[Math.floor(Math.random() * ns.length)];
  const m = makeCar(color, type); scene.add(m);
  return { a, b, t: Math.random(), v, base: v, yaw: 0, m, x: nodeC(a[0]), z: nodeC(a[1]), snap: true };
}
const TURN_R = 11;
// A point on the right-hand lane of edge a->b, d metres from a
function laneP(a, b, d) {
  const dx = Math.sign(b[0] - a[0]), dz = Math.sign(b[1] - a[1]);
  return { x: nodeC(a[0]) + dx * d - dz * LANE, z: nodeC(a[1]) + dz * d + dx * LANE, dx, dz };
}
const turns = (a, b, n) => n && (Math.sign(b[0] - a[0]) !== Math.sign(n[0] - b[0]) || Math.sign(b[1] - a[1]) !== Math.sign(n[1] - b[1]));
// Quadratic curve from the incoming lane to the outgoing lane around the corner
function cornerPos(a, b, n, u) {
  const A = laneP(a, b, P - TURN_R), B = laneP(b, n, TURN_R);
  const C = A.dx !== 0 ? { x: B.x, z: A.z } : { x: A.x, z: B.z };
  const k = 1 - u;
  return {
    x: k * k * A.x + 2 * k * u * C.x + u * u * B.x, z: k * k * A.z + 2 * k * u * C.z + u * u * B.z,
    yaw: Math.atan2(2 * k * (C.x - A.x) + 2 * u * (B.x - C.x), 2 * k * (C.z - A.z) + 2 * u * (B.z - C.z)),
  };
}
function chooseNext(a, b) {
  const ns = neighbors(b).filter(q => q[0] !== a[0] || q[1] !== a[1]);
  return ns[Math.floor(Math.random() * ns.length)] || a;
}
function stepTraffic(c, dt, seekAway) {
  if (!c.n) c.n = chooseNext(c.a, c.b);
  let want = c.base;
  const px = W.px(), pz = W.pz();
  const f = { x: Math.sin(c.yaw), z: Math.cos(c.yaw) }, rx = px - c.x, rz = pz - c.z, ahead = rx * f.x + rz * f.z, side = Math.abs(rx * f.z - rz * f.x);
  if (!seekAway && ahead > 0 && ahead < 13 && side < 2.8) want = 0;
  const d = c.t * P, turning = turns(c.a, c.b, c.n);
  if (turning && d > P - TURN_R - 14) want = Math.min(want, 6.2);
  if (c.prevTurn && d < TURN_R) want = Math.min(want, 7);
  if (!seekAway) {
    // Queue behind the car ahead and stop for red lights
    for (const o of traffic) if (o !== c && o.a[0] === c.a[0] && o.a[1] === c.a[1] && o.b[0] === c.b[0] && o.b[1] === c.b[1] && o.t > c.t && o.t - c.t < .095) { want = 0; break; }
    const axis = c.b[0] !== c.a[0] ? 'ew' : 'ns', edge = c.b[0] > 0 && c.b[0] < 8 && c.b[1] > 0 && c.b[1] < 8;
    if (edge && c.t > .74 && c.t < .855 && !Decor.green(axis)) want = 0;
  }
  // Brake and accelerate like a heavy car, not a switch
  c.v += clamp(want - c.v, -7 * dt, 3.2 * dt);
  c.t += c.v * dt / P;
  while (c.t >= 1) {
    c.t -= 1;
    c.prevTurn = turns(c.a, c.b, c.n) ? [c.a, c.b, c.n] : null;
    c.a = c.b; c.b = c.n; c.n = chooseNext(c.a, c.b);
  }
  const dd = c.t * P;
  let x, z, yaw;
  if (turns(c.a, c.b, c.n) && dd > P - TURN_R) { const q = cornerPos(c.a, c.b, c.n, .5 * (dd - (P - TURN_R)) / TURN_R); x = q.x; z = q.z; yaw = q.yaw; }
  else if (c.prevTurn && dd < TURN_R) { const [pa, pb, pn] = c.prevTurn, q = cornerPos(pa, pb, pn, .5 + .5 * dd / TURN_R); x = q.x; z = q.z; yaw = q.yaw; }
  else { const q = laneP(c.a, c.b, dd); x = q.x; z = q.z; yaw = Math.atan2(q.dx, q.dz); }
  if (c.snap) { c.x = x; c.z = z; c.yaw = yaw; c.snap = false; }
  c.x = damp(c.x, x, 14, dt); c.z = damp(c.z, z, 14, dt); c.yaw = angDamp(c.yaw, yaw, 12, dt);
  // A little body roll in the turn and dip under braking
  const u = c.m.userData;
  if (u.body) { u.body.rotation.z = damp(u.body.rotation.z, clamp(angDiff(yaw, c.lastYaw ?? yaw) / Math.max(dt, .001) * c.v * .004, -.05, .05), 6, dt); u.body.rotation.x = damp(u.body.rotation.x, clamp((c.v - (c.lastV ?? c.v)) / Math.max(dt, .001) * -.006, -.04, .04), 6, dt); }
  c.lastYaw = yaw; c.lastV = c.v;
  c.m.position.set(c.x, 0, c.z); c.m.rotation.y = c.yaw;
  if (Math.abs(rx) + Math.abs(rz) < 90) spinWheels(c.m, c.v * dt);
}
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

function resetCar() { Object.assign(car, { vx: 0, vz: 0, v: 0, vl: 0, steer: 0, yawRate: 0, wantExit: false, exitThen: null }); }

export const W = {
  built: false,
  init() {
    if (W.built) return;
    buildCity();
    beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 90, 14, 1, true), new THREE.MeshBasicMaterial({ color: '#ffc531', transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false }));
    ring = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.7, 32), new THREE.MeshBasicMaterial({ color: '#ffc531', side: THREE.DoubleSide, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; beam.visible = ring.visible = false;
    scene.add(beam, ring);
    car.mesh = makeCar('#c9a860'); car.inner = makeCarInterior(); scene.add(car.mesh, car.inner);
    // Driver's door on its own hinge so it can swing open and shut
    const dp = new THREE.Group(); dp.position.set(.975, .42, .95);
    const dm = new THREE.Mesh(new THREE.BoxGeometry(.05, .58, 1.25), new THREE.MeshLambertMaterial({ color: '#c9a860' })); dm.position.set(-.02, .29, -.62);
    const dw = new THREE.Mesh(new THREE.BoxGeometry(.04, .34, .9), new THREE.MeshLambertMaterial({ color: '#2d3f4a' })); dw.position.set(-.12, .76, -.6);
    const dh = new THREE.Mesh(new THREE.BoxGeometry(.04, .04, .14), new THREE.MeshLambertMaterial({ color: '#d6d0bd' })); dh.position.set(.04, .45, -1.05);
    dm.castShadow = true; dp.add(dm, dw, dh); car.mesh.userData.body.add(dp); car.door = dp; car.doorWant = 0;
    for (let i = 0; i < 38; i++) {
      const type = i % 11 === 0 ? 'cop' : i % 5 === 0 ? 'taxi' : i % 7 === 0 ? 'van' : i % 4 === 0 ? 'wagon' : i % 9 === 0 ? 'pickup' : 'sedan';
      const color = type === 'taxi' ? '#e7bd2d' : type === 'cop' ? '#2b2e36' : CARCOL[i % CARCOL.length];
      traffic.push(spawnTraffic(color, type, 8 + Math.random() * 4.5));
    }
    Crowd.init(scene);
    CarFx.init(scene);
    Guide.init(scene, LOC, PARKS);
    for (const l of Object.values(LOC)) {
      const p = new THREE.Group(); p.position.set(l.x - .72, l.key === 'hall' ? 1.1 : .18, l.doorZ + .1); p.userData.want = 0;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.44, 2.4, .08), new THREE.MeshLambertMaterial({ color: '#6d4526' })); panel.position.set(.72, 1.2, 0);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(.85, .8, .09), new THREE.MeshLambertMaterial({ color: '#7fa6b5' })); gl.position.set(.72, 1.68, 0);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), new THREE.MeshLambertMaterial({ color: '#e0bb54' })); knob.position.set(1.28, 1.05, .07);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.6, .05), new THREE.MeshLambertMaterial({ color: '#2a2019' })); frame.position.set(l.x, p.position.y + 1.27, l.doorZ + .03);
      p.add(panel, gl, knob); scene.add(p, frame); l.door = p;
    }
    W.built = true;
  },
  setPlayer() {
    if (P1.mesh) scene.remove(P1.mesh);
    P1.mesh = makeHuman(charLook(G.char)); scene.add(P1.mesh); gunKind = undefined; gunMesh = null;
  },
  enter() {
    W.init();
    if (!P1.mesh) W.setPlayer();
    G.view = { scene: zone ? zone.scene : scene, camera }; G.tick = W.update; G.lockable = true;
    camera.fov = 60; camera.near = .08; camera.far = 1500; camera.updateProjectionMatrix();
    hud(true); cine(false); refreshStat();
    W.snapCam();
    relock();
  },
  leave() { sfx.ambience('quiet'); hud(false); G.lockable = false; sfx.engine(false); sfx.skid(0); $('prompt').classList.remove('on'); Guide.hideMarker(); Guide.toggleMap(false); },
  snapCam() {
    cam.fx = W.px(); cam.fz = W.pz(); cam.fy = P1.inCar ? 1.9 : 1.45; cam.boom = P1.inCar ? 8 : 4.4;
    cam.x = cam.fx - Math.sin(cam.yaw) * cam.boom; cam.z = cam.fz - Math.cos(cam.yaw) * cam.boom; cam.y = 3.2;
  },
  px: () => P1.inCar ? car.x : P1.x,
  pz: () => P1.inCar ? car.z : P1.z,
  arrive(at, label) {
    const t = typeof at === 'string' ? LOC[at] : at;
    target = t; interactLabel = (label || `E: ${t.name}`).replace(/^E:\s*/, '[E] ');
    beam.visible = ring.visible = true;
    beam.position.set(t.x, zone && !zone.outdoor ? 2 : 45, t.z); ring.position.set(t.x, zone ? .05 : groundAt(t.x, t.z) + .08, t.z);
    Guide.setGoal(t);
    return new Promise(r => { arriveCb = () => { target = null; arriveCb = null; beam.visible = ring.visible = false; Guide.setGoal(null); r(); }; });
  },
  place(x, z, yaw) { Object.assign(P1, { x, z, yaw, inCar: false, vx: 0, vz: 0, enter: null }); cam.yaw = yaw; car.view = false; resetCar(); },
  placeCarNear(x, z) { car.x = x; car.z = z; resetCar(); },
  atLoc(k, dz = 2) { const l = LOC[k]; W.place(l.x, l.z + dz, Math.PI); },
  tail() {
    return new Promise(done => {
      const nodes = [[1, 7], [2, 7], [3, 7], [4, 7], [4, 6], [4, 5], [5, 5], [6, 5], [6, 6], [6, 7], [7, 7], [8, 7]];
      const m = makeCar('#25282d', 'sedan'); scene.add(m);
      const s0 = laneP(nodes[0], nodes[1], 30);
      P1.inCar = true; P1.enter = null; const c0 = laneP(nodes[0], nodes[1], 2);
      car.x = c0.x; car.z = c0.z; car.yaw = Math.atan2(c0.dx, c0.dz); resetCar(); cam.yaw = car.yaw; car.view = false;
      tail = { m, nodes, i: 0, t: 30 / P, x: s0.x, z: s0.z, yaw: Math.atan2(s0.dx, s0.dz), v: 6, sus: 0, lost: 0, done, grace: 4, goal: { x: s0.x, z: s0.z, name: 'レズニクの車', direct: true, h: 2.2 } };
      m.position.set(s0.x, 0, s0.z); m.rotation.y = tail.yaw;
      G.busy = true;
      Guide.setGoal(tail.goal);
      $('meter').hidden = false; W.snapCam();
      toast('黒い車を追え。近づきすぎても、離れすぎてもいけない。', 'radio', 7000);
    });
  },
  update(dt) {
    dt = Math.min(dt, .05);
    if (!G.ui) {
      if (input.hit.KeyM) { Guide.toggleMap(); if (Guide.isMapOpen()) tut.mapped++; }
      if (input.hit.KeyI) { tut.inv++; Inv.open(); }
      controls(dt); if (!zone) handleIncidents(dt);
      if (tail) updateTail(dt);
    } else { sfx.engine(false); sfx.skid(0); }
    sfx.ambience(G.ui && !zone ? 'quiet' : zone && !zone.outdoor ? 'room' : 'city');
    for (const l of Object.values(LOC)) if (l.door) l.door.rotation.y = damp(l.door.rotation.y, l.door.userData.want, 8, dt);
    if (zone) { zone.update(dt); if (zone.outdoor) { updateHostiles(dt); } }
    else {
      for (const c of traffic) stepTraffic(c, dt);
      if (incident && incident.car) stepTraffic(incident.car, dt, true);
      Crowd.update(dt, W.px(), W.pz(), car, P1.inCar, camera);
      Decor.tick();
      updateHostiles(dt);
      bookingTick();
      for (let i = stopped.length - 1; i >= 0; i--) if ((stopped[i].t -= dt) < 0) { scene.remove(stopped[i].m); stopped.splice(i, 1); }
    }
    if (P1.inCar) carCollisions();
    syncPlayer(dt);
    CarFx.update(car, car.slip, dt, P1.inCar);
    updateCam(dt);
    camera.updateMatrixWorld();
    updateMarker();
    Guide.update(dt, { x: W.px(), z: W.pz(), heading: P1.inCar ? car.yaw : P1.yaw, camYaw: P1.inCar && car.view ? car.yaw : cam.yaw, inCar: P1.inCar, speed: car.v, camera, zone });
    weaponHud();
    poiTick(dt); trialTick(dt);
    if (input.hit.KeyJ && !G.ui) W.onLeads?.();
    if (!G.ui) guidance();
    if (input.hit.Tab && !G.ui && W.onFile) { tut.filed++; W.onFile(); }
  },
};

function controls(dt) {
  const k = input.keys, S = G.settings, moved = input.dx || input.dy;
  if (moved) { cam.idle = 0; tut.looked += Math.abs(input.dx) + Math.abs(input.dy); } else cam.idle += dt;
  if (P1.inCar && car.view) cam.inYaw = clamp(cam.inYaw - input.dx * .0024 * S.sens, -1.3, 1.3);
  else {
    cam.yaw -= input.dx * .0024 * S.sens;
    cam.pitch = clamp(cam.pitch + input.dy * .0021 * S.sens * (S.invert ? -1 : 1), P1.aim ? -.55 : -.28, P1.aim ? .55 : .95);
  }
  if (!P1.inCar && !P1.aim) { if (k.ArrowLeft) cam.yaw += 2 * dt; if (k.ArrowRight) cam.yaw -= 2 * dt; }
  if (input.hit.KeyF && !tail && !zone && !P1.auto) toggleCar();
  if (input.hit.KeyV && !tail && !P1.inCar && !zone) summonCar();
  if (input.hit.KeyC && P1.inCar) { car.view = !car.view; cam.inYaw = 0; tut.viewed++; }
  if (P1.inCar) drive(dt); else { onFoot(dt); weaponLogic(dt); }
  interact();
}

function drive(dt) {
  const k = input.keys;
  const throttle = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), steer = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0);
  const ctl = car.wantExit ? { throttle: 0, steer: 0, hand: false, brake: true } : { throttle, steer, hand: !!k.Space };
  const r = stepCar(car, ctl, col, dt);
  car.slip = r.slip;
  if (r.impact > 3) { if (r.impact > 6) sfx.hurt(); cam.shake = Math.max(cam.shake, clamp(r.impact * .035, .08, .55)); }
  car.x = clamp(car.x, -BOUND, BOUND); car.z = clamp(car.z, -BOUND, BOUND);
  if (Math.abs(car.x) >= BOUND) car.vx *= -.2; if (Math.abs(car.z) >= BOUND) car.vz *= -.2;
  sfx.engine(true, car.v, throttle); sfx.skid(r.slip > 3.4 ? clamp((r.slip - 3) / 7, 0, 1) : 0);
  $('speed').innerHTML = `${Math.round(Math.abs(car.v) * 2.237)}<small>MPH</small>`;
  tut.driven += Math.abs(car.v) * dt;
  if (throttle) tut.drove += dt; if (k.Space && Math.abs(car.v) > 4) tut.drifted += dt;
  if (car.wantExit && Math.abs(car.v) < 1.3) exitCar();
}

function onFoot(dt) {
  sfx.engine(false); sfx.skid(0); car.slip = 0; $('speed').innerHTML = '';
  const k = input.keys;
  if (P1.auto) {
    const a = P1.auto; a.t += dt;
    const dx = a.x - P1.x, dz = a.z - P1.z, d = Math.hypot(dx, dz);
    if (d < .22 || a.t > 2.4) {
      P1.vx = damp(P1.vx, 0, 22, dt); P1.vz = damp(P1.vz, 0, 22, dt);
      const f = a.face ?? P1.yaw; moveBody(dt, f, 0); P1.yaw = angDamp(P1.yaw, f, 13, dt);
      if (Math.abs(Math.atan2(Math.sin(f - P1.yaw), Math.cos(f - P1.yaw))) < .1 || a.t > 2.9) { P1.auto = null; P1.vx = P1.vz = 0; a.res(); }
    } else {
      const sp = Math.min(3.6, d * 4 + .6);
      P1.vx = damp(P1.vx, dx / d * sp, 16, dt); P1.vz = damp(P1.vz, dz / d * sp, 16, dt);
      moveBody(dt, Math.atan2(dx, dz), 13);
    }
    return;
  }
  if (P1.emote) { P1.vx = damp(P1.vx, 0, 22, dt); P1.vz = damp(P1.vz, 0, 22, dt); moveBody(dt, P1.yaw, 0); return; }
  let mx = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), mz = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
  if (P1.enter) {
    if (mx || mz) P1.enter = null;
    else {
      P1.enter.t += dt;
      const dx = car.x + Math.cos(car.yaw) * 1.5 - P1.x, dz = car.z - Math.sin(car.yaw) * 1.5 - P1.z, d = Math.hypot(dx, dz);
      if (d < 1.9 && !P1.enter.opened) { P1.enter.opened = true; car.doorWant = -1.05; sfx.tick(); }
      if (d < .55 || P1.enter.t > 1.5) { P1.enter = null; P1.inCar = true; P1.vx = P1.vz = 0; setTimeout(() => { car.doorWant = 0; sfx.carDoor(); }, 380); cam.yaw = angDamp(cam.yaw, car.yaw, 30, .1); cam.idle = 9; sfx.tick(); return; }
      mx = 0; mz = 0;
      const sp = Math.min(6, d * 5);
      P1.vx = damp(P1.vx, dx / d * sp, 14, dt); P1.vz = damp(P1.vz, dz / d * sp, 14, dt);
      moveBody(dt, Math.atan2(dx, dz), 14);
      return;
    }
  }
  const moving = mx || mz, sprint = k.ShiftLeft || k.ShiftRight, slow = k.ControlLeft || k.AltLeft;
  const room = zone && !zone.outdoor;
  if (input.hit.KeyR && !room && Inv.cur()) { P1.aimOn = !P1.aimOn; P1.quick = false; sfx.tick(); }
  // Space near a threat draws, locks and fires in one press; the gun goes away once things are calm
  const threat = !room && Inv.cur() && (hostiles.some(h => h.st === 'fight' && Math.hypot(h.x - P1.x, h.z - P1.z) < 42) || (incident?.type === 'snatch' && !incident.stopped && Math.hypot(incident.x - P1.x, incident.z - P1.z) < 38));
  if (threat && !P1.aimOn && input.hit.Space) { P1.aimOn = true; P1.quick = true; }
  if (P1.quick && !threat) { P1.calm = (P1.calm || 0) + dt; if (P1.calm > 2.5) { P1.aimOn = false; P1.quick = false; } } else P1.calm = 0;
  if (room || !Inv.cur()) P1.aimOn = false;
  P1.aim = P1.aimOn || (!room && !!Inv.cur() && input.aim);
  if (input.hit.KeyC && !room) {
    if (P1.cover) { P1.cover = null; P1.crouch = false; sfx.tick(); }
    else { const cv = findPlayerCover(); if (cv) { P1.cover = cv; P1.crouch = true; sfx.roll(); W.coverTip?.(); } else { P1.crouch = !P1.crouch; sfx.tick(); } }
  }
  if (room) { P1.crouch = false; P1.cover = null; }
  // Dodge roll: a quick burst out of the line of fire
  if (input.hit.KeyX && !room && !P1.roll && P1.grounded) {
    let rx = 0, rz = 0;
    if (mx || mz) { const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw); rx = fx * mz - fz * mx; rz = fz * mz + fx * mx; } else { rx = -Math.sin(cam.yaw); rz = -Math.cos(cam.yaw); }
    const l = Math.hypot(rx, rz) || 1; P1.roll = { t: 0, x: rx / l, z: rz / l }; P1.cover = null; P1.crouch = false; sfx.roll(); tut.rolled = (tut.rolled || 0) + 1;
  }
  if (P1.roll) {
    const r = P1.roll; r.t += dt;
    const sp = 8.2 * (1 - r.t / .5);
    P1.vx = r.x * sp; P1.vz = r.z * sp;
    moveBody(dt, P1.aim ? cam.yaw : Math.atan2(r.x, r.z), 20);
    if (r.t > .5) P1.roll = null;
    return;
  }
  if (P1.cover) {
    // In cover: slide along the edge; stepping away (or a break in the wall) leaves cover
    const c = P1.cover, b = c.box;
    const cx = clamp(P1.x, b.x0, b.x1), cz = clamp(P1.z, b.z0, b.z1), dd = Math.hypot(P1.x - cx, P1.z - cz);
    if (dd > 1.5) { P1.cover = null; P1.crouch = false; }
    else {
      if (dd > .05) { c.nx = (P1.x - cx) / dd; c.nz = (P1.z - cz) / dd; }
      P1.crouch = !P1.aim;
      if (mx || mz) {
        const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw); let wx2 = fx * mz - fz * mx, wz2 = fz * mz + fx * mx;
        const away = wx2 * c.nx + wz2 * c.nz;
        if (away > .75) { P1.cover = null; P1.crouch = false; }
        else { wx2 -= c.nx * away; wz2 -= c.nz * away; const tl = Math.hypot(wx2, wz2); if (tl > .1) { P1.vx = damp(P1.vx, wx2 / tl * 2.2, 14, dt); P1.vz = damp(P1.vz, wz2 / tl * 2.2, 14, dt); } }
      } else { P1.vx = damp(P1.vx, 0, 18, dt); P1.vz = damp(P1.vz, 0, 18, dt); }
      // Hug the wall
      const err = dd - .72; P1.vx -= c.nx * err * 7; P1.vz -= c.nz * err * 7;
      if (P1.cover) { moveBody(dt, P1.aim ? cam.yaw : Math.atan2(-c.nx, -c.nz) + Math.PI, 10); if (P1.aim) P1.yaw = angDamp(P1.yaw, cam.yaw, 18, dt); return; }
    }
  }
  const top = P1.crouch ? 1.6 : P1.aim ? 2.1 : slow ? 1.4 : room ? (sprint ? 4 : 1.9) : sprint ? 6.6 : 2.7;
  let wx = 0, wz = 0;
  if (moving) {
    const l = Math.hypot(mx, mz); mx /= l; mz /= l;
    const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), rx = -fz, rz = fx;
    wx = (fx * mz + rx * mx) * top; wz = (fz * mz + rz * mx) * top;
    tut.walked += dt; if (sprint) tut.ran += dt;
  }
  // Acceleration gives weight; reversing direction bites harder
  const dot = P1.vx * wx + P1.vz * wz, rate = (moving ? (dot < 0 ? 40 : 21) : 25) * (P1.grounded ? 1 : .28);
  const dvx = wx - P1.vx, dvz = wz - P1.vz, dl = Math.hypot(dvx, dvz), step = Math.min(dl, rate * dt);
  if (dl > 1e-4) { P1.vx += dvx / dl * step; P1.vz += dvz / dl * step; }
  if (input.hit.Space && P1.grounded && !P1.aim) { P1.vy = 5.4; P1.grounded = false; tut.jumped++; sfx.tick(); }
  const face = P1.aim ? cam.yaw : moving ? Math.atan2(wx, wz) : P1.yaw;
  moveBody(dt, face, sprint ? 8.5 : 12);
  if (P1.aim) P1.yaw = angDamp(P1.yaw, cam.yaw, 18, dt);
}
function moveBody(dt, faceYaw, turnK) {
  const ox = P1.x, oz = P1.z, oy = P1.yaw;
  P1.x += P1.vx * dt; P1.z += P1.vz * dt;
  if (col.push(P1, .42)) {
    P1.vx = (P1.x - ox) / dt; P1.vz = (P1.z - oz) / dt;
    const v = Math.hypot(P1.vx, P1.vz); if (v > 7.5) { P1.vx *= 7.5 / v; P1.vz *= 7.5 / v; }
  }
  if (!zone) Crowd.pushOut(P1);
  P1.x = clamp(P1.x, -BOUND, BOUND); P1.z = clamp(P1.z, -BOUND, BOUND);
  const speed = Math.hypot(P1.vx, P1.vz);
  if (speed > .25) P1.yaw = angDamp(P1.yaw, faceYaw, turnK, dt);
  let dy = (P1.yaw - oy + Math.PI) % (Math.PI * 2); if (dy < 0) dy += Math.PI * 2; dy -= Math.PI;
  P1.side = damp(P1.side, clamp(-(dy / dt) * .035 * clamp(speed / 5, 0, 1), -.17, .17), 9, dt);
  const ground = groundAt(P1.x, P1.z);
  if (P1.grounded) P1.y = damp(P1.y, ground, 18, dt);
  else {
    P1.vy -= 15.5 * dt; P1.y += P1.vy * dt;
    if (P1.y <= ground && P1.vy < 0) { P1.y = ground; P1.grounded = true; P1.land = clamp(-P1.vy * .018, .03, .1); }
  }
  P1.land = damp(P1.land, 0, 9, dt);
  P1.air = damp(P1.air, P1.grounded ? 0 : 1, 16, dt);
  P1.move = damp(P1.move, clamp(speed / 1.5, 0, 1), 14, dt);
  P1.run = damp(P1.run, clamp((speed - 2.5) / 4.4, 0, 1), 8, dt);
  const A = .46 + .46 * P1.run;
  const before = Math.floor(P1.phase / Math.PI);
  P1.phase += speed * dt * (Math.PI * 2) / (4 * .82 * Math.sin(A));
  // Weight: lean into a start, rock back when pulling up
  const acc = (speed - (P1.lastSpeed ?? speed)) / Math.max(dt, 1e-3); P1.lastSpeed = speed;
  P1.accLean = damp(P1.accLean || 0, P1.grounded ? clamp(acc * .024, -.17, .13) : 0, 6, dt);
  // Coming to a stop, finish the stride so the feet end up side by side instead of frozen apart
  if (speed < .35 && P1.move > .02) P1.phase = damp(P1.phase, Math.round(P1.phase / Math.PI) * Math.PI, 9, dt);
  // Turning on the spot: little shuffling steps instead of spinning on a pin
  const turnRate = Math.abs(dy) / Math.max(dt, 1e-3);
  if (speed < .3 && P1.grounded && turnRate > 1.1) { P1.shuffle = Math.min(1, (P1.shuffle || 0) + dt * 7); P1.phase += Math.min(turnRate, 9) * dt * 1.5; }
  else P1.shuffle = damp(P1.shuffle || 0, 0, 7, dt);
  if (P1.grounded && speed > .6 && Math.floor(P1.phase / Math.PI) !== before) sfx.step(zone ? 'floor' : onWalk(P1.x, P1.z) ? 'walk' : 'road', clamp(speed / 6, .35, 1));
}

function toggleCar() {
  if (P1.inCar) { car.wantExit = true; car.exitThen = null; }
  else if (Math.hypot(P1.x - car.x, P1.z - car.z) < 7.5) P1.enter = { t: 0 };
}
function exitCar() {
  car.doorWant = -1.05; sfx.tick();
  setTimeout(() => { car.doorWant = 0; sfx.carDoor(); }, 650);
  const then = car.exitThen;
  P1.inCar = false; car.view = false; car.wantExit = false; car.exitThen = null; car.slip = 0;
  car.vx = car.vz = car.v = 0; car.yawRate = 0;
  const sx = Math.cos(car.yaw), sz = -Math.sin(car.yaw);
  P1.x = car.x + sx * 1.75; P1.z = car.z + sz * 1.75; P1.yaw = car.yaw; P1.vx = P1.vz = 0; P1.y = groundAt(P1.x, P1.z);
  col.push(P1, .42);
  if (then) then();
}
function summonCar() {
  let best = null, bd = 1e9;
  for (let a = 0; a <= N; a++) for (let b = 0; b < N; b++) {
    for (const [x, z, yaw] of [[nodeC(a) + LANE, blockC(b), 0], [blockC(b), nodeC(a) + LANE, Math.PI / 2]]) {
      const d = Math.hypot(x - P1.x, z - P1.z); if (d < bd) { bd = d; best = [x, z, yaw]; }
    }
  }
  const along = best[2] === 0 ? clamp(P1.z - best[1], -30, 30) : clamp(P1.x - best[0], -30, 30);
  if (best[2] === 0) best[1] += along; else best[0] += along;
  car.x = best[0]; car.z = best[1]; car.yaw = best[2]; resetCar(); sfx.radio(); toast('公用車を近くに手配した。');
}

function interact() {
  let txt = '';
  if (target && (!zone || target.indoor || zone.outdoor)) {
    const d = Math.hypot(W.px() - target.x, W.pz() - target.z);
    if (!P1.inCar && !P1.auto && !P1.emote && d < (target.indoor ? 1.75 : 3.2)) {
      txt = interactLabel;
      if (input.hit.KeyE) { txt = ''; arriveCb(); }
    }
  }
  // Any door in the city can be opened, story or not
  if (!txt && !zone && !P1.inCar && !P1.auto && !P1.emote && !P1.enter && !tail && !fight && !incident) {
    const l = Object.values(LOC).find(q => q.key !== 'docks' && q !== target && Math.hypot(P1.x - q.x, P1.z - q.z) < 2.7);
    if (l) { txt = `[E] ${l.name}に入る`; if (input.hit.KeyE) { txt = ''; W.onDoor?.(l.key); } }
  }
  if (zone?.free && !P1.auto && !P1.emote) {
    const sp = zone.spots.find(q => Math.hypot(P1.x - q.x, P1.z - q.z) < 1.7);
    if (Math.hypot(P1.x, P1.z - 4.75) < 1.8) { txt = '[E] ドアを開けて外に出る'; if (input.hit.KeyE) { txt = ''; W.onDoorExit?.(); } }
    else if (sp) { txt = `[E] ${sp.label}`; if (input.hit.KeyE) { txt = ''; W.onSpot?.(sp); } }
  }
  // Several places you may go next, in any order
  if (poi && !txt && !P1.inCar && !P1.auto && !P1.emote) {
    const inRoom = zone && !zone.outdoor;
    for (let k = 0; k < poi.pts.length; k++) {
      const p = poi.pts[k];
      if (p.off || (p.scene && p.scene !== curScene())) continue;
      if (Math.hypot(P1.x - p.x, P1.z - p.z) < (p.r || (inRoom ? 1.75 : 3))) { txt = `[E] ${p.label}`; if (input.hit.KeyE) { txt = ''; const r = poi.res; poiClear(); r(k); } break; }
    }
  }
  const ap = W.arrestPrompt();
  if (ap && !P1.auto && !P1.emote) { txt = ap[0]; if (input.hit.KeyE) { txt = ''; ap[1](); } }
  if (!txt && !zone && !P1.inCar && !P1.enter && !tail && Math.hypot(P1.x - car.x, P1.z - car.z) < 7.5) txt = '[F] 公用車に乗る';
  if (!txt) txt = lootTick(1 / 60) || txt;
  if (offer) txt = '[T] 無線に応答する';
  const ip = !ap && incPrompt();
  if (ip && !P1.auto && !P1.emote) { txt = ip[0]; if (input.hit.KeyE) { txt = ''; ip[1](); } }
  setPrompt(txt);
}
function setPrompt(txt) {
  const el = $('prompt');
  if (el.dataset.t !== txt) { el.dataset.t = txt; el.innerHTML = keycaps(txt); }
  el.classList.toggle('on', !!txt);
}

// "What should I do right now?" always answered in one line
function guidance() {
  const goal = Guide.goal();
  let next;
  if (tail) {
    const d = Math.hypot(car.x - tail.x, car.z - tail.z);
    next = d < 16 ? '近すぎる！ [S] で減速' : d > 60 ? '離れている！ [W] で加速' : '良い距離。このまま黒い車を追う';
  } else if (incident) next = incHint(incident);
  else if (offer) next = '[T] で無線に応答する';
  else if (hostiles.some(h => h.st === 'fight')) next = '[Space] で撃つ (自動で照準)。[←][→] で狙う相手を変える。[Q] で投降勧告';
  else if (hostiles.some(h => h.st === 'surrender' || h.st === 'down')) next = '犯人に近づいて [E] で手錠をかける';
  else if (hostiles.some(h => h.st === 'cuffed' && !h.story)) next = '手錠をかけた犯人の前で [E]。立たせて連行する';
  else if (hostiles.some(h => h.st === 'escort')) next = '容疑者を連れて公用車へ。車の横で [E] で後部座席に乗せる';
  else if (prisoners.length) next = `容疑者${prisoners.length}人を乗せている。黄色い印の「支局の留置場」へ運ぶ`;
  else if (!goal) next = zone?.free ? '自由に見て回れます。出るときは入口のドアで [E]' : zone ? '建物の中を調べる' : '街を巡回する。無線が入ったら [T]';
  else {
    const d = Math.round(Math.hypot(W.px() - goal.x, W.pz() - goal.z)), carD = Math.hypot(P1.x - car.x, P1.z - car.z);
    if (zone?.free) next = '自由に見て回れます。出るときは入口のドアで [E]';
    else if (zone) next = d < 2 ? interactLabel : `黄色い印「${goal.name}」まで歩く  残り${d}m`;
    else if (P1.inCar) next = d < 34 ? `到着。車を止めて [F] で降りる  残り${d}m` : d < 70 ? `もうすぐ到着。速度を落とす  残り${d}m` : `黄色い矢印に沿って運転  残り${d}m`;
    else if (d < 3.2) next = interactLabel;
    else if (d < 70) next = `光の柱「${goal.name}」まで歩く  残り${d}m`;
    else if (carD < 7.5) next = '[F] で公用車に乗る';
    else if (carD < 40) next = '公用車まで歩いて [F]';
    else next = '[V] で公用車を近くに呼ぶ';
  }
  Guide.next(next);

}

function syncPlayer(dt) {
  car.y = damp(car.y, onWalk(car.x, car.z) ? .18 : 0, 12, dt);
  car.mesh.position.set(car.x, car.y, car.z); car.mesh.rotation.y = car.yaw;
  const u = car.mesh.userData;
  u.body.rotation.x = car.pitch; u.body.rotation.z = car.roll;
  car.door.rotation.y = damp(car.door.rotation.y, car.doorWant, 9, dt);
  car.door.visible = car.doorWant !== 0 || Math.abs(car.door.rotation.y) > .04;
  spinWheels(car.mesh, car.v * dt, car.steer);
  P1.mesh.visible = !P1.inCar;
  if (!P1.inCar) {
    let look = 0;
    let diff = (cam.yaw - P1.yaw + Math.PI) % (Math.PI * 2); if (diff < 0) diff += Math.PI * 2; diff -= Math.PI;
    if (Math.abs(diff) < 1.9) look = clamp(diff, -.85, .85) * (1 - P1.run * .6);
    P1.look = damp(P1.look, look, 7, dt);
    P1.mesh.position.set(P1.x, P1.y, P1.z); P1.mesh.rotation.y = P1.yaw;
    const em = P1.emote;
    let crouch = P1.land + (P1.crouch ? .34 : 0) + (P1.roll ? .5 : 0);
    if (em) { em.t += dt; em.k = Math.min(1, Math.min(em.t, em.dur - em.t + .12) / .16); if (em.name === 'crouch') crouch += .46 * Math.max(0, em.k); }
    gait(P1.mesh, P1.phase, Math.max(P1.move, (P1.shuffle || 0) * .3), P1.run, { side: P1.side, look: P1.look, air: P1.air, crouch, lean: P1.accLean || 0 });
    if (P1.aim) { aimPose(P1.mesh); const u = P1.mesh.userData.parts; u.body.rotation.x = .05; u.head.rotation.y = 0; }
    if (P1.roll) { const k = P1.roll.t / .5; P1.mesh.userData.parts.body.rotation.x = Math.sin(k * Math.PI) * 1.1; P1.mesh.position.y = P1.y - Math.sin(k * Math.PI) * .35; }
    if (em) { EMOTE[em.name]?.(P1.mesh.userData.parts, Math.max(0, em.k), em.t); if (em.t >= em.dur) { P1.emote = null; em.res(); } }
    syncGun();
  }
  const inside = P1.inCar && car.view;
  car.inner.visible = inside; car.mesh.visible = !inside;
  car.inner.position.copy(car.mesh.position); car.inner.rotation.set(car.pitch * .5, car.yaw, car.roll * .5, 'YXZ');
  car.inner.userData.steer.rotation.z = -car.steer * 3.2;
  // Move the shadow box with the player in whole shadow-map texels, so shadow edges don't crawl
  const sx = W.px(), sz = W.pz(), tx = 116 / 2048;
  const a = sx * SUN_R.x + sz * SUN_R.z, b = sx * SUN_U.x + sz * SUN_U.z, da = Math.round(a / tx) * tx - a, db = Math.round(b / tx) * tx - b;
  const cx = sx + SUN_R.x * da + SUN_U.x * db, cy = SUN_U.y * db, cz = sz + SUN_R.z * da + SUN_U.z * db;
  sunLight.position.set(cx - 95, cy + 118, cz - 105); sunLight.target.position.set(cx, cy, cz);
}

function updateCam(dt) {
  cam.shake = Math.max(0, cam.shake - dt * 1.9);
  const sx = (Math.random() - .5) * cam.shake, sy = (Math.random() - .5) * cam.shake;
  if (P1.inCar && car.view) {
    const s = Math.sin(car.yaw), c = Math.cos(car.yaw), lx = .38, h = 1.42 + car.y, fz = -.5;
    if (cam.idle > 1) cam.inYaw = damp(cam.inYaw, clamp(car.steer * .9, -.3, .3), 5, dt);
    camera.position.set(car.x + c * lx + s * fz + sx * .3, h + sy * .3, car.z - s * lx + c * fz);
    const y = car.yaw + cam.inYaw;
    camera.lookAt(camera.position.x + Math.sin(y) * 5, h - .42 - car.pitch * 3, camera.position.z + Math.cos(y) * 5);
    camera.rotateZ(-car.roll * .6);
    setFov(72 + clamp(Math.abs(car.v) / 33, 0, 1) * 8, dt);
    return;
  }
  if (P1.inCar) {
    // Chase camera trails the direction of travel, and returns after free-look
    const sp = Math.hypot(car.vx, car.vz);
    const travel = car.v > 1.5 && sp > 2 ? Math.atan2(car.vx, car.vz) : car.yaw;
    const aim = car.yaw + ((((travel - car.yaw + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI) * .45;
    if (cam.idle > 1.3) {
      cam.yaw = angDamp(cam.yaw, aim, clamp(1.6 + sp * .2, 1.6, 6.5), dt);
      cam.pitch = damp(cam.pitch, .17, 2.5, dt);
    }
  }
  const speed = P1.inCar ? Math.abs(car.v) : Math.hypot(P1.vx, P1.vz);
  const dist = P1.inCar ? 7.4 + speed * .075 : P1.aim ? 2.35 : zone && !zone.outdoor ? 3.9 : 4.25 + P1.run * .55;
  const hgt = P1.inCar ? 1.75 : zone && !zone.outdoor ? 1.62 : P1.aim ? 1.62 + P1.y : 1.5 + P1.y * .5 - (P1.grounded ? 0 : .1);
  const shoulder = P1.inCar ? 0 : P1.aim ? .68 : zone && !zone.outdoor ? .62 : .42;
  const ahead = P1.inCar ? car.v * .05 : 0;
  const tx = W.px() + Math.sin(P1.inCar ? car.yaw : P1.yaw) * ahead, tz = W.pz() + Math.cos(P1.inCar ? car.yaw : P1.yaw) * ahead;
  const fk = P1.inCar ? 34 : 22;
  cam.fx = damp(cam.fx, tx, fk, dt); cam.fz = damp(cam.fz, tz, fk, dt); cam.fy = damp(cam.fy, hgt, 10, dt);
  const fw = { x: Math.sin(cam.yaw), z: Math.cos(cam.yaw) }, rt = { x: -fw.z, z: fw.x }, cp = Math.cos(cam.pitch), sp2 = Math.sin(cam.pitch);
  // A faint rise and fall with each footfall, as if a person were carrying the camera
  const bob = P1.inCar || P1.aim ? 0 : Math.abs(Math.cos(P1.phase)) * .05 * P1.move * (.35 + P1.run) * (P1.grounded ? 1 : 0);
  const base = { x: cam.fx + rt.x * shoulder, y: cam.fy + bob, z: cam.fz + rt.z * shoulder };
  const want = { x: base.x - fw.x * dist * cp, y: base.y + sp2 * dist, z: base.z - fw.z * dist * cp };
  const t = col.ray({ x: cam.fx, y: cam.fy, z: cam.fz }, want);
  const allowed = dist * Math.max(.16, t - .07);
  cam.boom = allowed < cam.boom ? allowed : damp(cam.boom, allowed, 5, dt);
  const b = cam.boom;
  camera.position.set(base.x - fw.x * b * cp + sx, Math.min(zone && !zone.outdoor ? 2.9 : 999, Math.max(.4, base.y + sp2 * b)) + sy, base.z - fw.z * b * cp + sx);
  if (P1.aim && !P1.inCar) {
    const ap = cam.pitch, cy = Math.cos(ap);
    camera.position.set(base.x - fw.x * b + sx, base.y + .1 + sy, base.z - fw.z * b + sx);
    camera.lookAt(camera.position.x + fw.x * cy * 20, camera.position.y - Math.sin(ap) * 20, camera.position.z + fw.z * cy * 20);
  } else camera.lookAt(base.x + fw.x * 2, base.y - (P1.inCar ? .1 : .05), base.z + fw.z * 2);
  setFov(P1.inCar ? 60 + clamp(speed / 33, 0, 1) * 17 : P1.aim ? 44 : zone && !zone.outdoor ? 70 : 60 + P1.run * 6, dt * (P1.aim ? 3 : 1));
}
function setFov(f, dt) {
  const n = damp(camera.fov, f, 5, dt);
  if (Math.abs(n - camera.fov) > .01) { camera.fov = n; camera.updateProjectionMatrix(); }
}
function updateMarker() {
  if (!beam.visible) return;
  const t = performance.now() * .003;
  ring.scale.setScalar((zone && !zone.outdoor ? .36 : 1) * (1 + Math.sin(t) * .07)); beam.material.opacity = .25 + Math.sin(t) * .07;
}
function carCollisions() {
  for (const c of traffic.concat(incident && incident.car ? [incident.car] : [])) {
    const dx = car.x - c.x, dz = car.z - c.z, d = Math.hypot(dx, dz);
    if (d < 3.5 && d > .01) {
      const nx = dx / d, nz = dz / d;
      car.x += nx * (3.5 - d); car.z += nz * (3.5 - d);
      const ovx = Math.sin(c.yaw) * c.v, ovz = Math.cos(c.yaw) * c.v;
      const vn = (car.vx - ovx) * nx + (car.vz - ovz) * nz;
      if (vn < 0) {
        car.vx -= nx * vn * 1.15; car.vz -= nz * vn * 1.15;
        c.v *= .3;
        if (-vn > 5) { sfx.hurt(); cam.shake = Math.max(cam.shake, clamp(-vn * .03, .08, .45)); }
      }
    }
  }
}

function updateTail(dt) {
  const t = tail, N2 = t.nodes, a = N2[t.i], b = N2[t.i + 1], n = N2[t.i + 2];
  const pd = Math.hypot(car.x - t.x, car.z - t.z), d0 = t.t * P, turning = n && turns(a, b, n);
  // Drives like a person: slows for corners, waits a little if you fall far behind
  let want = pd > 60 ? 7.5 : pd < 16 ? 13 : 11.5;
  if (turning && d0 > P - TURN_R - 16) want = Math.min(want, 6.5);
  if (t.prevTurn && d0 < TURN_R) want = Math.min(want, 7);
  t.v += clamp(want - t.v, -6 * dt, 2.6 * dt);
  t.t += t.v * dt / P;
  if (t.t >= 1) {
    t.t -= 1; t.prevTurn = turning ? [a, b, n] : null; t.i++;
    if (t.i >= N2.length - 1) return endTail(true);
  }
  const A2 = N2[t.i], B2 = N2[t.i + 1], C2 = N2[t.i + 2], dd = t.t * P;
  let q;
  if (C2 && turns(A2, B2, C2) && dd > P - TURN_R) q = cornerPos(A2, B2, C2, .5 * (dd - (P - TURN_R)) / TURN_R);
  else if (t.prevTurn && dd < TURN_R) q = cornerPos(...t.prevTurn, .5 + .5 * dd / TURN_R);
  else { const l = laneP(A2, B2, dd); q = { x: l.x, z: l.z, yaw: Math.atan2(l.dx, l.dz) }; }
  t.x = q.x; t.z = q.z; t.yaw = angDamp(t.yaw, q.yaw, 12, dt);
  t.m.position.set(t.x, 0, t.z); t.m.rotation.y = t.yaw;
  spinWheels(t.m, t.v * dt);
  t.goal.x = t.x; t.goal.z = t.z;
  t.grace -= dt;
  if (t.grace < 0) {
    if (pd < 15) t.sus += dt * (17 - pd) * 6; else t.sus = Math.max(0, t.sus - dt * 3);
    if (pd > 62) t.lost += dt * 19; else t.lost = Math.max(0, t.lost - dt * 7);
  }
  const danger = Math.max(t.sus, t.lost);
  $('meterL').textContent = t.sus >= t.lost && t.sus > 0 ? `気づかれそう ${Math.round(t.sus)}%  距離 ${Math.round(pd)}m` : t.lost > 0 ? `見失いそう ${Math.round(t.lost)}%  距離 ${Math.round(pd)}m` : `尾行中  距離 ${Math.round(pd)}m  (15〜62mを保つ)`;
  $('meterV').style.width = danger + '%'; $('meterV').style.background = danger > 65 ? '#c8432f' : '#f2b441';
  beam.visible = true; beam.position.set(t.x, 45, t.z); ring.visible = false;
  if (t.sus >= 100 || t.lost >= 100) endTail(false);
}
function endTail(ok) {
  const t = tail; tail = null; G.busy = false;
  scene.remove(t.m); $('meter').hidden = true; beam.visible = false; resetCar(); Guide.setGoal(null);
  t.done(ok);
}

// Random street crimes
function handleIncidents(dt) {
  // Episode 1 is the tutorial: keep the radio quiet so the lesson stays clear
  if (G.busy || tail || (G.mission || 0) < 8) { offer = null; return; }
  if (offer) {
    offer.t -= dt;
    if (input.hit.KeyT) { startIncident(offer.type); offer = null; }
    else if (offer.t <= 0) { offer = null; toast('別の部隊が対応した。', 'radio'); incTimer = 45; }
    return;
  }
  if (incident) return tickIncident(dt);
  incTimer -= dt;
  if (incTimer <= 0) {
    const type = nextIncType();
    offer = { type, t: 16 };
    toast(`無線: ${pick(RADIO[type])} 応答するなら T`, 'radio', 9000);
  }
}
// ---------- Radio calls: seven kinds of crime, dealt like a shuffled deck so none repeats back to back ----------
const pick = a => a[Math.floor(Math.random() * a.length)];
const randName = () => pick(SUSPECTS);
const INC_TYPES = ['getaway', 'snatch', 'armed', 'kidnap', 'fugitive', 'bomb', 'deal'];
const incBag = []; let lastInc = null;
function nextIncType() {
  if (!incBag.length) { incBag.push(...INC_TYPES.slice().sort(() => Math.random() - .5)); if (incBag[incBag.length - 1] === lastInc) incBag.reverse(); }
  return lastInc = incBag.pop();
}
const RADIO = {
  getaway: ['第一合衆国銀行で強盗。犯人は赤いセダンで州境へ逃走中。', '信用金庫が襲われた。赤いセダンが現金を積んで逃走中。'],
  snatch: ['連邦職員の書類かばんがひったくられた。犯人は赤い上着の男。', '郵便局の前で政府小切手がひったくられた。赤い上着の男が徒歩で逃走中。'],
  armed: ['武装した強盗が付近の商店を襲撃。', '質屋で発砲事件。犯人は複数、武装している。'],
  kidnap: ['実業家の娘が白いバンに押し込まれた。誘拐事件だ。', '目撃通報: 若い女性が白いバンに連れ込まれた。'],
  fugitive: ['最重要指名手配の男が街角で目撃された。', '連邦刑務所からの脱走犯が付近で目撃された。'],
  bomb: ['爆破予告の電話が入った。現場に不審な鞄がある。', '連邦ビル近くに不審物。爆破予告つきだ。'],
  deal: ['偽札の受け渡しがあるとの密告。張り込んで現場を押さえろ。', '密輸品の取引が行われるとの情報。取引の瞬間を確認しろ。'],
};
const beamAt = (x, z) => { beam.visible = true; beam.position.set(x, 45, z); };
const gy0 = (x, z) => onWalk(x, z) ? .18 : 0;
function incSpot(min, max) {
  const a = Math.random() * 6.28, r = min + Math.random() * (max - min);
  const p = { x: clamp(W.px() + Math.cos(a) * r, -300, 300), z: clamp(W.pz() + Math.sin(a) * r, -300, 300) };
  col.push(p, .9); return p;
}
function chaseCar(color, kind, v) {
  const c = spawnTraffic(color, kind, v);
  c.a = [clamp(Math.round(W.px() / P) + 4, 0, N), clamp(Math.round(W.pz() / P) + 4, 0, N)];
  c.b = neighbors(c.a)[0]; c.n = null; c.prevTurn = null; c.t = .1; c.snap = true;
  return c;
}
const briefcase = (x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.52, .36, .14), new THREE.MeshLambertMaterial({ color: '#4a3524' })); m.position.set(x, gy0(x, z) + .18, z); scene.add(m); return m; };
function startIncident(type, opt = {}) {
  let i;
  if (type === 'getaway') {
    const c = chaseCar('#b8352c', 'sedan', 15);
    i = { car: c, carName: '赤いセダン', need: 5, hold: 0, time: 60, title: '逃走車両を停止', xp: 90, goal: { x: c.x, z: c.z, name: '逃走車両', direct: false } };
    toast('赤いセダンを追え！ すぐ後ろを走り続けると停車させられる。', 'radio');
  } else if (type === 'kidnap') {
    const c = chaseCar('#e8e2d2', 'van', 16);
    i = { car: c, carName: '白いバン', need: 6, hold: 0, time: 75, title: '誘拐被害者を救出', xp: 140, goal: { x: c.x, z: c.z, name: '誘拐犯のバン', direct: false } };
    toast('白いバンを追え！ 中に人質がいる。体当たりより、張り付いて停車させろ。', 'radio', 6000);
  } else if (type === 'armed') {
    const p = incSpot(26, 40), n = 2 + (Math.random() < .5 ? 1 : 0);
    const list = []; for (let k = 0; k < n; k++) list.push(spawnHostile(p.x + k * 3 - n * 1.5, p.z + (k % 2) * 2.5));
    i = { list, foe: '強盗', time: 100, title: '武装強盗を制圧', xp: 90 + n * 15, goal: { x: p.x, z: p.z, name: '武装強盗', direct: true } };
    toast(`武装強盗${n}名だ！ 物陰を使え。Space で撃つ、Q で投降勧告。`, 'radio', 6500);
  } else if (type === 'fugitive') {
    const wa = opt.wanted;
    const p = wa ? W.walkSpot(wa.x + (Math.random() - .5) * 50, wa.z + (Math.random() - .5) * 50, 20) : incSpot(60, 105);
    const COAT = [['#6b4a2f', '茶色のコート'], ['#2f3a52', '紺のコート'], ['#7a2f2a', 'えんじ色のコート'], ['#4a5a3c', '深緑のコート'], ['#8a8a84', '灰色のコート']];
    const GL = [['shades', 'サングラス'], ['round', '丸メガネ'], ['none', '眼鏡なし']];
    const BD = [['mustache', '口ひげ'], ['beard', 'あごひげ'], ['none', 'ひげなし']];
    const f = wa ? { c: COAT[wa.c], g: GL[wa.g], b: BD[wa.b], ok: true } : { c: pick(COAT), g: pick(GL), b: pick(BD), ok: true };
    const people = [f];
    // Each look-alike differs from the wanted man in exactly one detail
    for (const [key, set] of [['c', COAT], ['g', GL], ['b', BD]]) people.push({ ...f, ok: false, [key]: pick(set.filter(v => v !== f[key])) });
    people.sort(() => Math.random() - .5);
    const crowd = people.map((q, k) => {
      const h = makeHuman({ coat: q.c[0], glasses: q.g[0], beard: q.b[0], outfit: 'trench', hairStyle: 'short', hair: '#2a1d14', skin: SKINS[1] });
      const s = { x: p.x + (k - 1.5) * 3.6 + (Math.random() - .5), z: p.z + (Math.random() - .5) * 3 }; col.push(s, .5);
      h.position.set(s.x, gy0(s.x, s.z), s.z); h.rotation.y = Math.random() * 6.28; scene.add(h);
      return { h, ok: q.ok, checked: false };
    });
    const desc = `${f.c[1]}・${f.g[1]}・${f.b[1]}`;
    if (wa) {
      i = { crowd, desc, x: p.x, z: p.z, time: 420, title: `指名手配犯 ${wa.name} を逮捕`, xp: 150, cash: wa.reward, wanted: wa, name: wa.name, charge: 'fugitive', goal: null };
      W.searchArea({ x: wa.x, z: wa.z, r: 55, name: wa.area, enter: `${wa.area}に着いた。手配書の特徴 (${desc}) の男を探せ。似た男が何人かいるはずだ。` });
      Guide.setGoal({ x: wa.x, z: wa.z, name: wa.area, direct: false, h: 2.2 });
      toast(`手配犯 ${wa.name} は「${wa.area}」にいるらしい。特徴: ${desc}`, 'radio', 9000);
    } else {
      i = { crowd, desc, x: p.x, z: p.z, time: 110, title: '指名手配犯を逮捕', xp: 120, name: randName(), charge: 'fugitive', goal: { x: p.x, z: p.z, name: '目撃地点', direct: false } };
      toast(`手配の特徴: ${desc}。似た男が何人かいる。よく見て [E] で身分証を確認しろ。`, 'radio', 9000);
    }
  } else if (type === 'bomb') {
    const p = incSpot(55, 95);
    i = { x: p.x, z: p.z, props: [briefcase(p.x, p.z)], time: 85, title: '時限爆弾を解除', xp: 130, arrest: false, failMsg: 'ドーン…！ 間に合わなかった。爆発で負傷者が出た。', goal: { x: p.x, z: p.z, name: '不審な鞄', direct: false } };
    toast('時間がない！ 現場へ急げ。鞄を調べたら、処理班が無線で指示を出す。', 'radio', 6000);
  } else if (type === 'deal') {
    const p = incSpot(60, 100);
    const crowd = [0, 1].map(k => {
      const h = makeHuman({ coat: k ? '#3a3f47' : '#5a4632', outfit: k ? 'leather' : 'trench', hairStyle: k ? 'slick' : 'bald', hair: '#1d1612', skin: SKINS[k ? 3 : 1], glasses: k ? 'shades' : 'none' });
      const x = p.x + (k ? 1.4 : -1.4), z = p.z; h.position.set(x, gy0(x, z), z); h.rotation.y = k ? -Math.PI / 2 : Math.PI / 2; scene.add(h);
      return { h, x, z };
    });
    i = { crowd, x: p.x, z: p.z, watch: 0, props: [briefcase(p.x, p.z + .2)], time: 120, title: '取引現場を摘発', xp: 130, goal: { x: p.x, z: p.z, name: '取引現場', direct: false } };
    toast('取引現場に近づき、7〜30m の距離で取引を見届けろ。近づきすぎると気づかれる。', 'radio', 7500);
  } else {
    const a = Math.random() * 6.28, h = makeHuman({ coat: '#b8352c', hairStyle: 'short', skin: SKINS[2] });
    const x = clamp(W.px() + Math.cos(a) * 28, -320, 320), z = clamp(W.pz() + Math.sin(a) * 28, -320, 320);
    h.position.set(x, .1, z); scene.add(h);
    i = { h, x, z, ph: 0, time: 45, yaw: 0, title: 'ひったくり犯を確保', xp: 60, charge: 'snatch', goal: { x, z, name: 'ひったくり犯', direct: true } };
    toast('赤い上着の男を追え！ 近づいて E で確保。', 'radio');
  }
  incident = Object.assign(i, { type, props: i.props || [] });
  $('meter').hidden = false;
  if (incident.goal) Guide.setGoal(incident.goal);
}
W.startIncident = (t, o) => { offer = null; if (incident) endIncident(false, true); startIncident(t, o); };
W.busyIncident = () => !!incident || !!offer;
W.incident = () => incident;
function stopChase(i) {
  const c = i.car; i.car = null; stopped.push({ m: c.m, t: 40 });
  const sx = c.x + Math.cos(c.yaw) * 2, sz = c.z - Math.sin(c.yaw) * 2;
  if (i.type === 'kidnap') {
    const v = makeHuman({ coat: '#c9b48a', female: true, hairStyle: 'pony', hair: HAIRC[2], skin: SKINS[1] });
    v.position.set(sx - Math.cos(c.yaw) * 4, gy0(sx, sz), sz + Math.sin(c.yaw) * 4); handsUp(v); scene.add(v); i.props.push(v);
    i.list = [spawnHostile(sx, sz, { charge: 'kidnap' }), spawnHostile(sx + 2.5, sz + 1.5, { charge: 'kidnap' })];
    i.foe = '誘拐犯'; i.time = 90; i.goal.direct = true; i.goal.name = '誘拐犯';
    toast('バンが止まった！ 誘拐犯2人が銃を持って降りてくる。人質に当てるな！', 'radio', 6000);
    return;
  }
  W.surrenderAt(sx, sz, randName(), 'getaway');
  if (Math.random() < .4) { spawnHostile(sx + 2.2, sz + 1.2, { charge: 'getaway' }); toast('逃走車が止まった！ 運転手は投降…だが助手席の男が銃を抜いた！', 'radio', 5000); }
  else toast('逃走車が止まった！ 運転手が手を上げて降りてくる。E で手錠。', 'good', 5000);
  endIncident(true);
}
function bust(i, clean) {
  for (const q of i.crowd) scene.remove(q.h);
  i.list = i.crowd.map((q, k) => spawnHostile(q.x, q.z, { charge: 'deal', st: clean && k === 0 && Math.random() < .5 ? 'surrender' : 'fight' }));
  i.crowd = null; i.foe = '売人'; i.time = 90; i.goal.direct = true;
  if (clean) toast('受け渡しの瞬間を確認した！ 踏み込め！ [Q] で投降勧告。', 'good', 5000);
  else { i.title = '取引現場で撃ち合い'; i.xp = 70; toast('気づかれた！ 売人が銃を抜いた！ (近づきすぎた)', 'radio', 5000); }
}
function checkId(i, p) {
  p.checked = true; p.h.rotation.y = Math.atan2(P1.x - p.h.position.x, P1.z - p.h.position.z);
  if (p.ok) {
    toast('「…くそっ！」 男が身分証を投げ捨てて走り出した！ 追って [E] で確保。撃って止めてもいい。', 'good', 5500);
    for (const q of i.crowd) if (q !== p) scene.remove(q.h);
    Object.assign(i, { type: 'snatch', h: p.h, x: p.h.position.x, z: p.h.position.z, ph: 0, yaw: 0, time: 40, crowd: null });
    if (i.wanted) { W.searchArea(null); i.goal = { x: i.x, z: i.z, name: i.wanted.name, direct: true }; Guide.setGoal(i.goal); }
    i.goal.direct = true; i.goal.name = '指名手配犯';
  } else {
    sfx.bad(); i.time -= 8;
    toast(pick(['「何だよ、人違いだろ」 — 別人だった。特徴を見直せ。 (−8秒)', '「俺はただの会計士だ！」 — 別人だった。 (−8秒)', '身分証は本物。別人だ。特徴をもう一度確かめろ。 (−8秒)']), 'radio', 3800);
  }
}
async function defuse(i) {
  i.busy = true;
  const cols = ['赤', '青', '黄', '緑'].sort(() => Math.random() - .5);
  const parts = ['時計', '電池', '雷管', 'どこにもつながっていない'];
  const rule = Math.random() < .55 ? ['雷管', '「雷管につながる線を切れ。ほかは触るな」'] : ['電池', '「振動センサー付きだ、雷管の線には触るな。電池の線を切って電源を落とせ」'];
  const k = await choose(cols.map(c => `${c}の線を切る`), '爆弾処理班 (無線)', `鞄の中に手製の時限爆弾。 ${cols.map((c, n) => `${c}→${parts[n]}`).join(' ／ ')}。 処理班: ${rule[1]}`);
  i.busy = false;
  if (incident !== i) return;
  if (parts[k] === rule[0]) { sfx.good(); toast('カチッ…タイマーが止まった。爆弾を解除した！', 'good', 4500); endIncident(true); }
  else { sfx.bang(); cam.shake = .7; P1.hp = Math.max(20, P1.hp - 40); toast('バチッ！ 起爆装置が火を噴いた。とっさに飛びのいて軽傷で済んだが、解除は失敗だ。', 'radio', 5500); i.failMsg = ''; endIncident(false); }
}
function incPrompt() {
  const i = incident; if (!i || P1.inCar || i.busy) return null;
  const near = (x, z, r) => Math.hypot(x - P1.x, z - P1.z) < r;
  if (i.type === 'snatch' && i.h && near(i.x, i.z, 3.2)) return ['[E] 確保する', () => { W.cuffedAt(i.h, i.x, i.z, i.name || randName(), i.charge || 'snatch'); i.h = null; endIncident(true); }];
  if (i.crowd && i.type === 'fugitive') { const p = i.crowd.find(q => !q.checked && near(q.h.position.x, q.h.position.z, 2.6)); if (p) return ['[E] 呼び止めて身分証を確認する', () => checkId(i, p)]; }
  if (i.type === 'bomb' && near(i.x, i.z, 2.8)) return ['[E] 不審な鞄を調べる', () => defuse(i)];
  return null;
}
function incHint(i) {
  if (i.car) return P1.inCar ? `${i.carName}のすぐ後ろを走り続ける` : `[F] 車に乗って${i.carName}を追う`;
  if (i.list) return '物陰を使って撃つ。[Q] で投降勧告。倒れた犯人には [E] で手錠';
  if (i.type === 'snatch') return '逃げる男に走って近づき [E]。撃って止めてもいい';
  if (i.type === 'fugitive') return `手配の特徴: ${i.desc}。当てはまる男に近づいて [E]`;
  if (i.type === 'bomb') return '急いで現場へ。鞄に近づいて [E] で調べる';
  if (i.type === 'deal') return '7〜30m の距離で取引を見届ける。近づきすぎると気づかれる';
  return '';
}
function tickIncident(dt) {
  const i = incident; if (!i.busy) i.time -= dt;
  let progress = 0, label = '';
  if (i.car) {
    const d = Math.hypot(car.x - i.car.x, car.z - i.car.z);
    if (P1.inCar && d < 16) i.hold += dt;
    progress = i.hold / i.need * 100; label = `停車させる ${Math.round(progress)}%  残り${Math.ceil(i.time)}秒`;
    i.goal.x = i.car.x; i.goal.z = i.car.z; beamAt(i.car.x, i.car.z);
    if (i.hold >= i.need) return stopChase(i);
  } else if (i.list) {
    const open = i.list.filter(q => q.st === 'fight' || q.st === 'surrender' || q.st === 'down');
    label = `${i.foe || '犯人'} 残り${open.length}名  残り${Math.ceil(i.time)}秒`; progress = (1 - open.length / i.list.length) * 100;
    if (open[0]) { i.goal.x = open[0].x; i.goal.z = open[0].z; beamAt(open[0].x, open[0].z); }
    if (!open.length) return endIncident(true);
  } else if (i.type === 'snatch') {
    const dx = i.x - W.px(), dz = i.z - W.pz(), d = Math.hypot(dx, dz) || 1;
    const sp = i.stopped ? 0 : d < 30 ? 5.5 : 3.2;
    const p = { x: i.x + dx / d * sp * dt + (i.stopped ? 0 : Math.sin(i.ph * .23) * dt * 2.6), z: i.z + dz / d * sp * dt + (i.stopped ? 0 : Math.cos(i.ph * .19) * dt * 2.6) };
    col.push(p, .45); p.x = clamp(p.x, -BOUND, BOUND); p.z = clamp(p.z, -BOUND, BOUND);
    i.yaw = Math.atan2(p.x - i.x, p.z - i.z); i.x = p.x; i.z = p.z; i.ph += dt * 13;
    i.h.position.set(i.x, gy0(i.x, i.z), i.z); i.h.rotation.y = i.yaw; if (i.stopped) handsUp(i.h); else gait(i.h, i.ph, 1, .8);
    label = `犯人まで ${Math.round(d)}m  残り${Math.ceil(i.time)}秒`; progress = clamp(100 - d * 2, 0, 100);
    i.goal.x = i.x; i.goal.z = i.z; beamAt(i.x, i.z);
  } else if (i.type === 'fugitive') {
    const d = Math.hypot(i.x - W.px(), i.z - W.pz());
    label = `手配: ${i.desc}  残り${Math.ceil(i.time)}秒`; progress = clamp(100 - d, 0, 100);
    if (!i.wanted) { if (d < 25) i.goal.direct = true; beamAt(i.x, i.z); }
  } else if (i.type === 'bomb') {
    const d = Math.hypot(i.x - W.px(), i.z - W.pz());
    label = `不審物まで ${Math.round(d)}m  爆発まで${Math.ceil(i.time)}秒`; progress = clamp(100 - d, 0, 100);
    if (d < 25) i.goal.direct = true;
    beamAt(i.x, i.z);
  } else if (i.type === 'deal') {
    const d = Math.hypot(i.x - W.px(), i.z - W.pz());
    for (const q of i.crowd) q.h.rotation.y += Math.sin(performance.now() / 700 + q.x) * dt * .3;
    if (d < 7) return bust(i, false);
    if (d < 30) i.watch += dt;
    progress = i.watch / 8 * 100;
    label = d < 30 ? `張り込み中 ${Math.round(progress)}%  (7m 以内に入ると気づかれる)` : `取引現場まで ${Math.round(d)}m  残り${Math.ceil(i.time)}秒`;
    if (d < 45) i.goal.direct = true;
    beamAt(i.x, i.z);
    if (i.watch >= 8) return bust(i, true);
  }
  $('meterL').textContent = label; $('meterV').style.width = progress + '%'; $('meterV').style.background = '#f2b441';
  if (i.time <= 0) endIncident(false);
}
function endIncident(ok, quiet) {
  const i = incident; incident = null; $('meter').hidden = true; incTimer = 55 + Math.random() * 35;
  if (i.wanted) W.searchArea(null);
  if (i.car) scene.remove(i.car.m); if (i.h) scene.remove(i.h);
  for (const q of i.crowd || []) scene.remove(q.h);
  for (const m of i.props) scene.remove(m);
  // Suspects already in cuffs stay with you to be booked; only the ones still free get away
  if (i.list && !ok) i.list.filter(q => q.st === 'fight' || q.st === 'surrender' || q.st === 'down').forEach(removeHostile);
  if (target) { beamAt(target.x, target.z); Guide.setGoal(target); } else { beam.visible = false; Guide.setGoal(null); }
  if (quiet) return;
  if (ok) {
    G.solved++; sfx.good(); award(i.xp, i.title); W.pay?.(i.cash || Math.round(i.xp * 1.5), i.wanted ? '懸賞金' : '事件の報奨金');
    if (i.wanted) W.onWantedDone?.(i.wanted);
    if (i.type === 'kidnap') toast('人質は無事に保護された。', 'good', 4000);
    if (i.arrest !== false && !G.seen?.bookHint) { G.seen = G.seen || {}; G.seen.bookHint = 1; toast('手錠をかけた犯人は、連行して公用車へ。支局の留置場で引き渡すと記録に残る。', 'radio', 6500); }
  } else { sfx.bad(); toast(i.failMsg ?? '犯人を取り逃がした。', 'radio', 5000); }
}

W.renderer = renderer;
// ---------- Interiors, doors and emotes ----------
const groundAt = (x, z) => {
  if (zone) return 0;
  const h = LOC.hall, cz = blockC(h.b[1]);
  if (Math.abs(x - h.x) < 17 && z > cz + 12 && z < cz + 18.6) return .18 + clamp((18.6 - (z - cz)) / 5.4, 0, 1) * 1.1;
  return onWalk(x, z) ? .18 : 0;
};
const mix = (a, b, k) => a + (b - a) * k;
const EMOTE = {
  push(p, k) { p.armR.rotation.x = mix(p.armR.rotation.x, -1.5, k); p.foreR.rotation.x = mix(p.foreR.rotation.x, -.25, k); p.body.rotation.x += .1 * k; },
  reach(p, k, t) { for (const [a, f] of [[p.armR, p.foreR], [p.armL, p.foreL]]) { a.rotation.x = mix(a.rotation.x, -1.15 + Math.sin(t * 7) * .05, k); f.rotation.x = mix(f.rotation.x, -.45, k); } p.body.rotation.x += .14 * k; p.head.rotation.x += .16 * k; },
  crouch(p, k, t) { for (const [a, f] of [[p.armR, p.foreR], [p.armL, p.foreL]]) { a.rotation.x = mix(a.rotation.x, -.95, k); f.rotation.x = mix(f.rotation.x, -.42 + Math.sin(t * 6) * .06, k); } p.head.rotation.x += .32 * k; p.body.rotation.x += .26 * k; },
  type(p, k, t) { for (const [a, f, o] of [[p.armR, p.foreR, 0], [p.armL, p.foreL, 2]]) { a.rotation.x = mix(a.rotation.x, -.78, k); f.rotation.x = mix(f.rotation.x, -.88 + Math.sin(t * 15 + o) * .08, k); } p.head.rotation.x += .16 * k; p.body.rotation.x += .1 * k; },
  badge(p, k) { p.armR.rotation.x = mix(p.armR.rotation.x, -1.32, k); p.armR.rotation.z = mix(p.armR.rotation.z, .12, k); p.foreR.rotation.x = mix(p.foreR.rotation.x, -.42, k); },
};
W.zone = () => zone;
W.enterZone = z => {
  zone = z; col = z.col; G.busy = true;
  scene.remove(P1.mesh, ring, beam); z.scene.add(P1.mesh, ring, beam);
  if (!z.outdoor) { beam.scale.set(.3, .05, .3); beam.position.y = 2; cam.pitch = .24; }
  beam.visible = ring.visible = false;
  Guide.setGoal(null);
};
W.leaveZone = () => {
  zone.scene.remove(P1.mesh, ring, beam); scene.add(P1.mesh, ring, beam);
  beam.scale.set(1, 1, 1); beam.visible = ring.visible = false; zone = null; col = cityCol; G.busy = false;
  Guide.setGoal(null);
  // A story goal waiting outside comes back after a free visit
  if (target && !target.indoor) { beam.position.set(target.x, 45, target.z); ring.position.set(target.x, groundAt(target.x, target.z) + .08, target.z); beam.visible = ring.visible = true; Guide.setGoal(target); }
};
W.stepOutside = k => { const l = LOC[k]; W.place(l.x, l.z + .35, 0); P1.y = groundAt(P1.x, P1.z); l.door.rotation.y = 1.5; l.door.userData.want = 0; };
W.walkTo = (x, z, face) => new Promise(res => { P1.aim = false; P1.auto = { x, z, face, res, t: 0 }; });
W.emote = (name, dur = .8) => new Promise(res => { P1.aim = false; P1.emote = { name, dur, t: 0, k: 0, res }; });
W.openDoor = async k => {
  const l = LOC[k];
  await W.walkTo(l.x, l.z - .1, Math.PI);
  await W.emote('push', .42);
  l.door.userData.want = 1.6; sfx.door();
  await W.walkTo(l.x, l.doorZ + .62, Math.PI);
};
W.hideMarks = on => { if (on) { beam.visible = ring.visible = false; P1.mesh.visible = false; } };
W.cancelArrive = () => { if (arriveCb) { target = null; arriveCb = null; beam.visible = ring.visible = false; Guide.setGoal(null); } };
W.untilInside = () => new Promise(res => { const iv = setInterval(() => { if (zone) { clearInterval(iv); res(); } }, 100); });

const curScene = () => zone ? zone.scene : scene;
// ---------- Combat: over-the-shoulder gunfights, cover, arrests ----------
let gunMesh = null, gunKind, wCd = 0, wRel = 0, hudKey = '', hurtT = 0, spread = 0, snapT = null, snapTime = 0, hitT = 0, sinceHurt = 9, aimTarget = null, freeT = 0, nextT = 0, killT = 0;
const shells = [];
const muzzleLight = new THREE.PointLight('#ffb35a', 0, 9, 2);
const hostiles = [], tracers = [], puffs = [];
const flashM = new THREE.Mesh(new THREE.IcosahedronGeometry(.09, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.5, 1.2) }));
flashM.visible = false; scene.add(flashM);
const SUSPECTS = ['ヴィンス・カルーソ', 'デューイ・マックス', 'リロイ・ハント', 'カール・ベッカー', 'ミッキー・オルソン', 'トニー・ルッソ', 'ジェイク・ドラン', 'ルー・パーカー', 'ボビー・クイン', 'エディ・ヴォス'];
const CHARGES = { armed: '武装強盗・連邦職員への発砲', snatch: '連邦職員の書類窃盗', getaway: '銀行強盗・州境逃走', kidnap: '誘拐・人質の監禁', fugitive: '逃亡 (連邦指名手配)', deal: '偽造通貨の取引・共謀', story: '誘拐・スパイ行為の共謀' };
P1.hp = 100; P1.armor = 50;
function tracer(a, b, color) {
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color, transparent: true, opacity: .9 }));
  curScene().add(l); tracers.push({ l, t: .08 });
}
function puff(p, color = '#d8cfb8') {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.1, 0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .8 }));
  m.position.copy(p); curScene().add(m); puffs.push({ m, t: .4 });
}
function fxTick(dt) {
  for (let i = tracers.length - 1; i >= 0; i--) { const q = tracers[i]; q.t -= dt; q.l.material.opacity = Math.max(0, q.t / .08); if (q.t <= 0) { curScene().remove(q.l); q.l.parent?.remove(q.l); q.l.geometry.dispose(); tracers.splice(i, 1); } }
  for (let i = puffs.length - 1; i >= 0; i--) { const q = puffs[i]; q.t -= dt; q.m.scale.setScalar(1 + (.4 - q.t) * 6); q.m.material.opacity = Math.max(0, q.t * 2); if (q.t <= 0) { q.m.parent?.remove(q.m); puffs.splice(i, 1); } }
  if (flashM.visible && (flashM.t -= dt) <= 0) flashM.visible = false;
  muzzleLight.intensity = Math.max(0, muzzleLight.intensity - dt * 400);
  for (let i = shells.length - 1; i >= 0; i--) {
    const s = shells[i]; s.t += dt; s.v.y -= 9.8 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += dt * 14; s.m.rotation.z += dt * 9;
    if (s.m.position.y < .03) { s.m.position.y = .03; s.v.multiplyScalar(.3); s.v.y = Math.abs(s.v.y) * .4; }
    if (s.t > 1.4) { s.m.parent?.remove(s.m); shells.splice(i, 1); }
  }
  killT = Math.max(0, killT - dt); const km = $('wKill'); if (km) km.style.opacity = killT > 0 ? Math.min(1, killT * 3) : 0;
}
const shellGeo = new THREE.BoxGeometry(.025, .025, .06), shellMat = new THREE.MeshLambertMaterial({ color: '#c9a246' });
function ejectShell() {
  if (gunKind === 'revolver') return;
  const m = new THREE.Mesh(shellGeo, shellMat), p = muzzlePos(); m.position.copy(p).add(new THREE.Vector3(0, .05, 0));
  const r = { x: -Math.cos(cam.yaw), z: Math.sin(cam.yaw) };
  curScene().add(m); shells.push({ m, t: 0, v: new THREE.Vector3(r.x * 2.4 + (Math.random() - .5), 2.4 + Math.random(), r.z * 2.4 + (Math.random() - .5)) });
  if (shells.length > 24) { const o = shells.shift(); o.m.parent?.remove(o.m); }
}
// Is there something solid to duck behind within reach?
function findPlayerCover() {
  let best = null, bd = 1.6;
  for (const b of boxesNear(P1.x, P1.z, 5)) {
    if (b.y1 < .95 || b.y0 > .3) continue;
    const cx = clamp(P1.x, b.x0, b.x1), cz = clamp(P1.z, b.z0, b.z1), d = Math.hypot(P1.x - cx, P1.z - cz);
    if (d < bd && d > .01) { bd = d; best = { box: b, nx: (P1.x - cx) / d, nz: (P1.z - cz) / d }; }
  }
  return best;
}
const muzzlePos = () => { const v = new THREE.Vector3(); (gunMesh || P1.mesh).getWorldPosition(v); v.y += .05; return v.addScaledVector(new THREE.Vector3(Math.sin(cam.yaw), 0, Math.cos(cam.yaw)), .35); };
function dmgNum(p, n, head) {
  const v = p.clone().project(camera); if (v.z > 1) return;
  const el = document.createElement('div'); el.className = 'dnum' + (head ? ' head' : ''); el.textContent = head ? `${n} ヘッド` : n;
  el.style.left = (v.x + 1) * innerWidth / 2 + (Math.random() - .5) * 30 + 'px'; el.style.top = (1 - v.y) * innerHeight / 2 + 'px';
  $('dnums').append(el); setTimeout(() => el.remove(), 900);
}
function syncGun() {
  const id = G.inv?.equip || null;
  if (id !== gunKind) {
    gunMesh?.parent?.remove(gunMesh);
    gunMesh = id ? handModel(id) : null; gunKind = id;
    if (gunMesh) P1.mesh.userData.parts.foreR.add(gunMesh);
  }
  if (gunMesh) gunMesh.visible = !!P1.aim;
}
function weaponHud() {
  const inRoom = zone && !zone.outdoor, w = Inv.cur(), a = Inv.ammo(), show = !!w && !inRoom && !P1.inCar;
  const key = show ? `${w.short}${a.mag}/${a.res}${wRel > 0}` : '';
  if (key !== hudKey) { hudKey = key; const el = $('wWpn'); el.hidden = !show; if (show) el.innerHTML = `<small>${w.short}</small><b>${wRel > 0 ? '装填中' : a.mag + ' / ' + a.res}</b><span><kbd>R</kbd>構える <kbd>Space</kbd>撃つ <kbd>←</kbd><kbd>→</kbd>標的 <kbd>Shift</kbd>頭を狙う <kbd>C</kbd>物陰 <kbd>X</kbd>回避</span>`; }
  const hp = $('wHp'), fighting = hostiles.some(e => e.st === 'fight');
  hp.hidden = (P1.hp >= 100 && !fighting) || !!inRoom;
  if (!hp.hidden) { hp.querySelector('i').style.width = P1.hp + '%'; hp.querySelector('em').style.width = P1.armor * 2 + '%'; }
  hurtT = Math.max(0, hurtT - .025); $('wHurt').style.opacity = Math.max(hurtT, P1.hp < 35 ? .45 : 0);
  const cv = $('wCover'), cvOn = !!P1.cover && !P1.inCar;
  if (cv.hidden === cvOn) { cv.hidden = !cvOn; cv.innerHTML = '<b>物陰</b>  <kbd>R</kbd> 顔を出して撃つ  <kbd>A</kbd><kbd>D</kbd> 横へ移動  <kbd>C</kbd> 離れる'; }
  const cr = $('wCross'); cr.hidden = !(P1.aim && !P1.inCar && !inRoom);
  cr.style.setProperty('--gap', (5 + spread * 46).toFixed(1) + 'px');
  hitT = Math.max(0, hitT - 1 / 60); $('wHit').style.opacity = hitT > 0 ? 1 : 0;
  lockHud();
}
// Camera-centre ray with weapon spread; head and body are separate targets
function aimRay(sp = 0) {
  const o = camera.position.clone(), d = new THREE.Vector3(); camera.getWorldDirection(d);
  d.x += (Math.random() - .5) * sp; d.y += (Math.random() - .5) * sp; d.z += (Math.random() - .5) * sp; d.normalize();
  const end = { x: o.x + d.x * 120, y: o.y + d.y * 120, z: o.z + d.z * 120 }, wall = col.ray(o, end) * 120;
  const test = (x, y, z, r) => { const cx = x - o.x, cy = y - o.y, cz = z - o.z, t = cx * d.x + cy * d.y + cz * d.z; if (t < 1.5 || t > wall) return null; const dx = cx - d.x * t, dy = cy - d.y * t, dz = cz - d.z * t; return dx * dx + dy * dy + dz * dz < r * r ? t : null; };
  let best = null, bt = 1e9, head = false;
  for (const h of hostiles) {
    if (!['fight', 'surrender'].includes(h.st)) continue;
    const low = h.crouch ? .42 : 0, th = test(h.x, 1.7 - low, h.z, .17), tb = test(h.x, 1.22 - low, h.z, .34) ?? test(h.x, .82 - low * .5, h.z, .28);
    const t = th ?? tb; if (t !== null && t < bt) { bt = t; best = h; head = th !== null; }
  }
  if (incident?.type === 'snatch' && !incident.stopped) { const t = test(incident.x, 1.2, incident.z, .45); if (t !== null && t < bt) { bt = t; best = 'snatch'; head = false; } }
  const civ = Crowd.aimAt(o, d, Math.min(wall, bt));
  return { o, d, wall, best, bt, head, civ };
}
// Aim point on a suspect: the chest, or the head when Shift is held or the chest is hidden behind cover
const chest = t => {
  const p = { x: t.x, y: (t.crouch ? .85 : 1.25) + (P1.head && t !== incident ? .43 : 0), z: t.z };
  if (!P1.head && t !== incident && col.ray(camera.position, p) < .97) p.y = t.crouch ? 1.05 : 1.5;
  return p;
};
function aimAt(t, k, dt) {
  const c = chest(t), dx = c.x - camera.position.x, dz = c.z - camera.position.z, dy = c.y - camera.position.y;
  // A little hand sway; holding Shift (head shot) steadies it
  const now = performance.now() / 1000, sw = (P1.head ? .004 : .011) + spread * .01;
  cam.yaw = angDamp(cam.yaw, Math.atan2(dx, dz) + Math.sin(now * 1.7) * sw, k, dt);
  cam.pitch = damp(cam.pitch, -Math.atan2(dy, Math.hypot(dx, dz)) + Math.sin(now * 2.3 + 1) * sw * .8, k, dt);
}
function weaponLogic(dt) {
  const w = Inv.cur(), a = Inv.ammo();
  wCd -= dt; spread = Math.max(0, spread - dt * 1.4); sinceHurt += dt; fxTick(dt);
  if (!w) return;
  for (let i = 0; i < 3; i++) if (input.hit['Digit' + (i + 1)]) Inv.slot(i);
  if (wRel > 0) { wRel -= dt; if (wRel <= 0) { const n = Math.min(w.mag - a.mag, a.res); a.mag += n; a.res -= n; } }
  if (zone && !zone.outdoor) return;
  if (a.mag <= 0 && a.res > 0 && wRel <= 0) { wRel = w.reload; sfx.reload(); }
  if (input.hit.KeyQ) shoutWorld();
  if (!P1.aim) { P1.wasAim = false; snapT = null; aimTarget = null; return; }
  // Raising the gun locks on to the nearest threat and stays on it (GTA style).
  // Moving the cursor takes over for a moment; ← → switch targets; Shift aims for the head.
  P1.head = !!(input.keys.ShiftLeft || input.keys.ShiftRight);
  if (!P1.wasAim) { P1.wasAim = true; snapT = pickLock() || pickLock(true); snapTime = 9; freeT = 0; }
  if ((input.hit.ArrowLeft || input.hit.ArrowRight) && hostiles.some(e => e.st === 'fight')) { snapT = cycleLock(input.hit.ArrowLeft ? 1 : -1, snapT); snapTime = 9; freeT = 0; sfx.tick(); }
  if (Math.abs(input.dx) + Math.abs(input.dy) > 4) freeT = .8;
  freeT = Math.max(0, freeT - dt);
  // When the locked suspect goes down, move on to the next one after a beat
  if (snapT && snapT !== 'snatch' && snapT.st !== 'fight') { nextT += dt; if (nextT > .35) { nextT = 0; snapT = pickLock() || pickLock(true); if (snapT) { snapTime = 9; sfx.tick(); } } } else nextT = 0;
  const st = snapT === 'snatch' ? (incident && !incident.stopped ? incident : null) : snapT && snapT.st === 'fight' ? snapT : null;
  if (st && !freeT) aimAt(st, 11, dt);
  else {
    // Aim friction: the sight slows and gently sticks when it passes over a suspect
    let best = null, bd = .075;
    for (const e of hostiles) {
      if (e.st !== 'fight') continue;
      const c = chest(e), v = new THREE.Vector3(c.x - camera.position.x, c.y - camera.position.y, c.z - camera.position.z), dist = v.length(); v.normalize();
      const f = new THREE.Vector3(); camera.getWorldDirection(f);
      const ang = Math.acos(clamp(f.dot(v), -1, 1)); if (ang < bd && dist < 60) { bd = ang; best = e; }
    }
    if (best) { aimAt(best, 3.2, dt); if (!freeT) snapT = best; }
  }
  const r = aimRay(), cr = $('wCross');
  aimTarget = r.best && r.best !== 'snatch' ? r.best : st && st !== incident ? st : null;
  cr.className = r.civ ? 'civ' : r.best ? 'foe' : '';
  const want = input.click || (input.keys.Space && (w.auto || input.hit.Space)) || (w.auto && input.down && document.pointerLockElement);
  if (!want || wCd > 0 || wRel > 0) return;
  if (r.civ) { if (input.click || input.hit.Space) { sfx.empty(); toast('安全装置: 市民に向けて発砲はできない。', '', 1800); } return; }
  if (a.mag <= 0) { sfx.empty(); wCd = .25; return; }
  a.mag--; wCd = w.rate;
  if (a.mag === 0 && a.res > 0) { wRel = w.reload; sfx.reload(); }
  if (!zone) Crowd.panic(P1.x, P1.z, 55);
  sfx.shot(); cam.shake = Math.max(cam.shake, gunKind === 'shotgun' ? .16 : .08); camera.fov += gunKind === 'shotgun' ? 2.4 : 1.1; camera.updateProjectionMatrix();
  if (!muzzleLight.parent) scene.add(muzzleLight);
  if (muzzleLight.parent !== curScene()) curScene().add(muzzleLight);
  ejectShell(); sfx.shell();
  const moving = Math.hypot(P1.vx, P1.vz) > 1, sp = (w.spread + spread * .05 + (moving ? .03 : 0)) * (P1.crouch ? .7 : 1);
  const pellets = gunKind === 'shotgun' ? 6 : 1;
  const m0 = muzzlePos(); curScene().add(flashM); flashM.position.copy(m0); flashM.visible = true; flashM.t = .05; muzzleLight.position.copy(m0); muzzleLight.intensity = 26;
  let anyHit = false;
  for (let k = 0; k < pellets; k++) {
    const q = aimRay(sp + (pellets > 1 ? .07 : 0));
    const dist = q.best ? q.bt : Math.min(q.wall, 120), hp = q.o.clone().addScaledVector(q.d, dist);
    if (k < 2) tracer(m0, hp, '#ffe1a0');
    if (q.civ) continue;
    if (q.best === 'snatch') { incident.stopped = true; anyHit = true; toast('犯人が止まった。近づいて E で確保。', 'good', 2600); }
    else if (q.best) {
      const fall = gunKind === 'shotgun' ? clamp(1.4 - q.bt / 18, .25, 1) : 1;
      const dmg = Math.round(w.dmg / pellets * (pellets > 1 ? 1.6 : 1) * fall * (q.head ? 2.2 : 1));
      q.best.hp -= dmg; q.best.flinch = .3; q.best.alert = 1; anyHit = true; dmgNum(hp, dmg, q.head);
      { const kb = { x: q.best.x + q.d.x * .22, z: q.best.z + q.d.z * .22 }; col.push(kb, .4); q.best.x = kb.x; q.best.z = kb.z; }
      puff(hp, '#8a3a2a');
      if (q.best.hp <= 0 && q.best.st !== 'down') {
        q.best.kx = q.d.x; q.best.kz = q.d.z; q.best.spin = (Math.random() - .5) * .8;
        downHostile(q.best); G.hitstop = .07; killT = .5; sfx.kill();
        if (!hostiles.some(e => e.st === 'fight')) G.slowmo = .55;
      }
    } else if (q.wall < 119) { puff(hp); puff(hp, '#ffc46a'); }
  }
  // Recoil climbs the sight, bloom widens the crosshair
  cam.pitch -= gunKind === 'shotgun' ? .06 : gunKind === 'smg' ? .012 : .035; spread = Math.min(1.2, spread + (gunKind === 'smg' ? .12 : .32));
  if (anyHit) hitFx();
}
function hitFx() { hitT = .16; sfx.hit(); }
function lockList() {
  const cands = hostiles.filter(h => h.st === 'fight' && Math.hypot(h.x - P1.x, h.z - P1.z) < 50).map(h => [h, h.x, h.z]);
  if (incident?.type === 'snatch' && !incident.stopped) cands.push(['snatch', incident.x, incident.z]);
  return cands.map(([h, x, z]) => [h, Math.atan2(Math.sin(Math.atan2(x - P1.x, z - P1.z) - cam.yaw), Math.cos(Math.atan2(x - P1.x, z - P1.z) - cam.yaw))]).sort((a, b) => a[1] - b[1]);
}
function cycleLock(dir, cur) {
  const l = lockList(); if (!l.length) return null;
  const i = l.findIndex(q => q[0] === cur);
  return l[((i < 0 ? 0 : i + dir) % l.length + l.length) % l.length][0];
}
function pickLock(any = false) {
  let best = null, bs = 1e9;
  for (const [h, a] of lockList()) {
    const t = h === 'snatch' ? incident : h, d = Math.hypot(t.x - P1.x, t.z - P1.z), score = d + Math.abs(a) * 30;
    if ((any || Math.abs(a) < 1.6) && score < bs) { bs = score; best = h; }
  }
  return best;
}
// Brackets and a health bar over whoever is under the sight
function lockHud() {
  const el = $('lockMark'), t = aimTarget;
  if (!P1.aim || !t || (zone && !zone.outdoor)) { el.hidden = true; return; }
  const v = new THREE.Vector3(t.x, t.crouch ? .9 : 1.25, t.z).project(camera);
  if (v.z > 1) { el.hidden = true; return; }
  el.hidden = false;
  el.style.transform = `translate(${(v.x + 1) * innerWidth / 2 - 32}px,${(1 - v.y) * innerHeight / 2 - 46}px)`;
  el.querySelector('u b').style.width = Math.max(0, t.hp / (t.maxHp || 110)) * 100 + '%';
  el.querySelector('small').textContent = `${t.name || '武装犯'}  ${Math.round(Math.hypot(t.x - P1.x, t.z - P1.z))}m`;
  el.className = hitT > 0 ? 'hit' : '';
}
function spawnHostile(x, z, o = {}) {
  const h = makeHuman({ coat: o.coat || ['#3f4438', '#4a3a2c', '#2f3540'][Math.floor(Math.random() * 3)], hair: '#1d1612', hairStyle: ['short', 'bald', 'slick'][Math.floor(Math.random() * 3)], skin: SKINS[Math.floor(Math.random() * 5)], tie: '#1d1a17', shirt: '#a9a18c', pants: '#2a2926', beard: Math.random() < .4 ? 'stubble' : 'none' });
  const p = { x, z }; col.push(p, .5);
  h.position.set(p.x, zone ? 0 : onWalk(p.x, p.z) ? .18 : 0, p.z); aimPose(h); curScene().add(h);
  const gun = new THREE.Mesh(new THREE.BoxGeometry(.07, .4, .1), new THREE.MeshLambertMaterial({ color: '#111' })); gun.position.set(0, -.5, .03); h.userData.parts.foreR.add(gun);
  const e = { maxHp: o.hp || 110, h, gun, x: p.x, z: p.z, hp: o.hp || 110, st: o.st || 'fight', cd: 1.2 + Math.random() * 1.5, ph: 0, name: o.name || SUSPECTS[Math.floor(Math.random() * SUSPECTS.length)], charge: o.charge || 'armed', story: !!o.story, mode: 'cover', modeT: 0, peek: 0, cover: null, burst: 0 };
  if (e.st === 'surrender') { gun.visible = false; handsUp(h); }
  hostiles.push(e);
  return e;
}
function removeHostile(e) { e.h.parent?.remove(e.h); const i = hostiles.indexOf(e); if (i >= 0) hostiles.splice(i, 1); e.st = 'gone'; }
function downHostile(e) { e.st = 'down'; e.gun.visible = false; e.fall = 0; e.crouch = false; sfx.good(); toast(`${e.name}を無力化。近づいて E で手錠をかける。`, 'good', 3000); }
function cuffHostile(e) {
  e.st = 'cuffed'; e.gun.visible = false; e.h.rotation.x = 0; e.h.position.y = onWalk(e.x, e.z) ? .18 : 0; kneelCuffed(e.h);
  G.solved++; sfx.good(); award(35, `${e.name}を逮捕`);
  W.emote('crouch', .7);
}
function shoutWorld() {
  sfx.radio(); toast('「FBIだ！ 武器を捨てて手を上げろ！」', '', 2000);
  for (const e of hostiles) {
    if (e.st !== 'fight' || Math.hypot(e.x - P1.x, e.z - P1.z) > 24) continue;
    const scared = e.hp < e.maxHp * .6 ? .3 : 0;
    if (Math.random() < .18 + scared + G.stats.talk * .05) { e.st = 'surrender'; e.gun.visible = false; e.crouch = false; handsUp(e.h); toast(`${e.name}が投降した。`, 'good', 2200); }
  }
}
// Cover points: the far side of nearby cars, boxes and walls, as seen from the player
function boxesNear(x, z, r) {
  const out = new Set(), c = 40;
  for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++) for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) for (const b of col.map.get(i + ',' + j) || []) out.add(b);
  return [...out];
}
function findCover(e, px, pz) {
  let best = null, bs = 1e9;
  for (const b of boxesNear(e.x, e.z, 16)) {
    if (b.y1 < 1) continue;
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, dx = cx - px, dz = cz - pz, d = Math.hypot(dx, dz) || 1;
    const hw = Math.max(b.x1 - b.x0, b.z1 - b.z0) / 2;
    if (hw > 14) continue;
    const tx = cx + dx / d * (Math.abs(dx) / d * (b.x1 - b.x0) / 2 + Math.abs(dz) / d * (b.z1 - b.z0) / 2 + .75), tz = cz + dz / d * (Math.abs(dx) / d * (b.x1 - b.x0) / 2 + Math.abs(dz) / d * (b.z1 - b.z0) / 2 + .75);
    const pd = Math.hypot(tx - px, tz - pz); if (pd < 7 || pd > 34) continue;
    const s = Math.hypot(tx - e.x, tz - e.z) + Math.abs(pd - 16) * .4 + (hostiles.some(o => o !== e && o.cover && Math.hypot(o.cover.x - tx, o.cover.z - tz) < 2) ? 20 : 0);
    if (s < bs) { bs = s; best = { x: tx, z: tz }; }
  }
  return best;
}
function crouchPose(h) {
  const p = h.userData.parts;
  p.legL.rotation.x = p.legR.rotation.x = -1.05; p.shinL.rotation.x = p.shinR.rotation.x = 1.75; p.footL.rotation.x = p.footR.rotation.x = -.6;
  p.legL.position.y = p.legR.position.y = .88 - .42; p.body.position.y = .92 - .42; p.body.rotation.x = .25;
}
function escortPose(h) {
  const p = h.userData.parts;
  p.armR.rotation.set(.5, 0, .22); p.armL.rotation.set(.5, 0, -.22); p.foreR.rotation.x = p.foreL.rotation.x = -.35; p.body.rotation.x = .12;
}
function updateHostiles(dt) {
  if (P1.invuln > 0) P1.invuln -= dt;
  const fighting = hostiles.some(e => e.st === 'fight');
  if (!fighting && sinceHurt > 4 && P1.hp < 100) P1.hp = Math.min(100, P1.hp + dt * 12);
  const px = W.px(), pz = W.pz();
  for (const e of hostiles) {
    const H = e.h, gy = zone ? 0 : onWalk(e.x, e.z) ? .18 : 0;
    if (e.st === 'down') { if (e.fall < 1) { e.fall = Math.min(1, e.fall + dt * 2.6); if (e.kx !== undefined) { const p = { x: e.x + e.kx * dt * 3.2 * (1 - e.fall), z: e.z + e.kz * dt * 3.2 * (1 - e.fall) }; col.push(p, .4); e.x = p.x; e.z = p.z; } H.position.set(e.x, gy + .3 * e.fall, e.z); H.rotation.x = -Math.PI / 2 * e.fall * e.fall; H.rotation.z = (e.spin || 0) * e.fall; } continue; }
    if (e.st === 'escort') {
      // Walk handcuffed a step behind the agent
      const fx = Math.sin(P1.yaw), fz = Math.cos(P1.yaw), tx = P1.x - fx * 1.4 - fz * .5, tz = P1.z - fz * 1.4 + fx * .5, dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz);
      if (d > 12) { e.x = tx; e.z = tz; }
      else if (d > .3) { const sp = Math.min(4.5, d * 2.2); const p = { x: e.x + dx / d * sp * dt, z: e.z + dz / d * sp * dt }; col.push(p, .4); e.x = p.x; e.z = p.z; e.ph += dt * sp * 3.4; H.rotation.y = angDamp(H.rotation.y, Math.atan2(dx, dz), 8, dt); }
      H.position.set(e.x, gy, e.z); H.rotation.x = 0; gait(H, e.ph, d > .3 ? 1 : 0, 0); escortPose(H); continue;
    }
    if (e.st !== 'fight') continue;
    const dx = px - e.x, dz = pz - e.z, d = Math.hypot(dx, dz) || 1;
    if (e.flinch > 0) e.flinch -= dt;
    e.modeT -= dt;
    // Pick or refresh a cover spot; rush when the agent gets close
    if (e.mode === 'cover' && (!e.cover || e.modeT < 0)) { e.cover = findCover(e, px, pz); e.modeT = 6 + Math.random() * 5; if (!e.cover) e.mode = 'open'; }
    if (d < 7 && e.mode !== 'rush') { e.mode = 'rush'; e.modeT = 3; }
    if (e.mode === 'rush' && e.modeT < 0) { e.mode = 'cover'; e.cover = null; }
    let mx = 0, mz = 0;
    if (e.mode === 'cover' && e.cover) { const cx = e.cover.x - e.x, cz = e.cover.z - e.z, cd = Math.hypot(cx, cz); if (cd > .4) { mx = cx / cd; mz = cz / cd; } }
    else if (e.mode === 'open' && d > 16) { mx = dx / d; mz = dz / d; }
    else if (e.mode === 'rush' && d > 4) { mx = -dz / d * .7 + dx / d * .3; mz = dx / d * .7 + dz / d * .3; }
    const inCover = e.mode === 'cover' && e.cover && !mx && !mz;
    e.peek -= dt;
    if (inCover && e.peek < -1.6 - Math.random() * 1.4) e.peek = .9 + Math.random() * .9;
    e.crouch = inCover && e.peek <= 0;
    if (mx || mz) {
      const sp = e.mode === 'rush' ? 3.6 : 4.2, p = { x: e.x + mx * sp * dt, z: e.z + mz * sp * dt }; col.push(p, .45);
      e.x = p.x; e.z = p.z; e.ph += dt * sp * 3.4;
    }
    H.position.set(e.x, gy, e.z); H.rotation.x = 0;
    H.rotation.y = angDamp(H.rotation.y, mx || mz ? (e.crouch ? Math.atan2(mx, mz) : Math.atan2(dx, dz)) : Math.atan2(dx, dz), 9, dt);
    if (e.crouch) crouchPose(H); else { legsGait(H, e.ph, mx || mz ? 1 : 0, .5); aimPose(H); }
    if (e.flinch > 0) H.userData.parts.body.rotation.x = -e.flinch * 1.3;
    // Fire in short bursts while exposed
    e.cd -= dt;
    if (!e.crouch && e.cd <= 0 && d < 40 && !G.ui) {
      const ph = P1.cover && !P1.aim ? .7 : P1.crouch ? 1 : 1.4;
      const seen = col.ray({ x: e.x, y: 1.5, z: e.z }, { x: px, y: ph, z: pz }) > .97;
      e.burst = e.burst > 0 ? e.burst - 1 : 2 + Math.floor(Math.random() * 2);
      e.cd = e.burst > 0 ? .16 : 1.3 + Math.random() * 1.4;
      if (!seen) continue;
      if (!zone && Math.random() < .3) Crowd.panic(e.x, e.z, 50);
      sfx.far();
      const m = new THREE.Vector3(e.x + Math.sin(H.rotation.y) * .55, 1.35, e.z + Math.cos(H.rotation.y) * .55);
      curScene().add(flashM); flashM.position.copy(m); flashM.visible = true; flashM.t = .05;
      const speed = Math.hypot(P1.vx, P1.vz) + (P1.inCar ? Math.abs(car.v) : 0);
      let p = clamp(.28 - d * .006, .06, .26) * (P1.crouch ? .55 : 1) * (P1.cover ? (P1.aim ? .45 : .3) : 1) * (speed > 4 ? .6 : 1) * (P1.inCar ? .7 : 1);
      const hit = Math.random() < p, aim = new THREE.Vector3(px + (hit ? 0 : (Math.random() - .5) * 3), 1.3 + (hit ? 0 : Math.random()), pz + (hit ? 0 : (Math.random() - .5) * 3));
      tracer(m, aim, '#ffcf8a');
      if (!hit && Math.hypot(aim.x - px, aim.z - pz) < 1.8) { sfx.whiz(); cam.shake = Math.max(cam.shake, .05); }
      if (hit) hurtPlayer(7 + Math.random() * 6, e);
    }
  }
}
function hurtPlayer(n, from) {
  if (P1.roll || P1.invuln > 0) return;
  sinceHurt = 0;
  if (P1.armor > 0) { const a = Math.min(P1.armor, n * .7); P1.armor -= a; n -= a; }
  P1.hp -= n; hurtT = 1; sfx.hurt(); cam.shake = .18;
  const el = $('wDmg'); el.style.opacity = 1; el.style.transform = `rotate(${-(Math.atan2(from.x - W.px(), from.z - W.pz()) - cam.yaw)}rad)`;
  setTimeout(() => { el.style.opacity = 0; }, 450);
  if (P1.hp <= 0) knockedOut();
}
function legsGaitW(h, ph) { legsGait(h, ph, 1, .5); }
async function knockedOut() {
  P1.hp = 100; P1.armor = G.owned?.vest ? 100 : 50; hurtT = 0;
  if (fight) {
    const open = fight.list.filter(q => q.st === 'fight');
    const e = open[0] || fight.list[0], dx = P1.x - e.x, dz = P1.z - e.z, d = Math.hypot(dx, dz) || 1;
    const p = { x: e.x + dx / d * 24, z: e.z + dz / d * 24 }; col.push(p, .6);
    P1.cover = null; P1.roll = null; P1.aimOn = false; P1.invuln = 2.5;
    await fadeIn(true); W.place(p.x, p.z, Math.atan2(-dx, -dz)); W.snapCam(); for (const q of open) { q.cover = null; q.mode = 'cover'; } await fadeIn(false);
    await infoCard('やられた！', '少し離れた場所からやり直す。<b>倒した犯人はそのまま</b>だ。<br><br>コツ: [C] で物陰に入り、[R] で顔を出して撃つ。撃たれ続けたら [X] で転がって離れよう。', 'やり直す');
    return;
  }
  toast('撃たれて倒れた。救急隊に運ばれ、支局前で態勢を立て直す。', 'radio', 5000);
  const f = fight; if (f) f.retreat = true;
  if (incident?.type === 'armed') endIncident(false);
  if (zone?.outdoor) W.place(-60, -70, 0); else { const l = LOC.office; W.place(l.x + 3, l.z + 5, Math.PI); }
  W.snapCam();
}
// ---------- Taking suspects in: cuff, escort, back seat, booking ----------
const BOOK = { x: 0, z: 0 };
const prisoners = [];
W.prisoners = () => prisoners.length;
function arrestPrompt() {
  if (P1.inCar || (zone && !zone.outdoor)) return null;
  const near = hostiles.find(h => (h.st === 'surrender' || h.st === 'down') && Math.hypot(h.x - P1.x, h.z - P1.z) < 2.4);
  if (near) return ['[E] 手錠をかける', () => cuffHostile(near)];
  const kneel = hostiles.find(h => h.st === 'cuffed' && !h.story && Math.hypot(h.x - P1.x, h.z - P1.z) < 2.4);
  if (kneel) return ['[E] 立たせて連行する', () => { kneel.st = 'escort'; sfx.tick(); toast(`${kneel.name}を連行中。公用車まで連れて行き、E で後部座席に乗せる。`, 'good', 4500); }];
  const esc = hostiles.filter(h => h.st === 'escort');
  if (esc.length && Math.hypot(P1.x - car.x, P1.z - car.z) < 5) return [`[E] 容疑者を後部座席に乗せる (${esc.length}人)`, () => {
    for (const e of esc) { e.st = 'incar'; e.h.visible = false; prisoners.push(e); }
    car.doorWant = -1.05; setTimeout(() => { car.doorWant = 0; sfx.carDoor(); }, 500);
    toast(`容疑者を乗せた。支局の留置場 (地図の黄色い印) まで運んで引き渡す。`, 'good', 5000);
  }];
  return null;
}
function bookingTick() {
  if (!prisoners.length) return;
  const l = LOC.office; BOOK.x = l.x + 25; BOOK.z = l.z + 9.5;
  if (!target && !fight && !tail && Guide.goal() !== bookGoal) { bookGoal.x = BOOK.x; bookGoal.z = BOOK.z; Guide.setGoal(bookGoal); }
}
const bookGoal = { x: 0, z: 0, name: '支局の留置場', direct: false, h: 2.4 };
function bookPrompt() {
  if (!prisoners.length) return null;
  const d = Math.hypot(W.px() - BOOK.x, W.pz() - BOOK.z);
  if (d > 9 || (P1.inCar && Math.abs(car.v) > 2)) return null;
  return [`[E] 容疑者 ${prisoners.length}人を引き渡す`, () => W.book()];
}
W.book = async () => {
  const list = prisoners.splice(0);
  if (P1.inCar) { car.wantExit = true; }
  Guide.setGoal(target || null);
  for (const e of list) {
    G.booked = (G.booked || 0) + 1;
    await W.onBook?.(e.name, CHARGES[e.charge] || CHARGES.armed, G.booked);
    award(70, `${e.name}を収監`); W.pay?.(100, '連行手当');
    removeHostile(e);
  }
  W.afterBook?.();
};
W.arrestPrompt = () => arrestPrompt() || bookPrompt();
W.bookingTick = bookingTick;
W.surrenderAt = (x, z, name, charge) => spawnHostile(x, z, { st: 'surrender', name, charge });
W.cuffedAt = (h, x, z, name, charge) => {
  scene.remove(h);
  const e = spawnHostile(x, z, { st: 'surrender', name, charge }); cuffHostile(e); return e;
};
// Story shootouts: resolve when every suspect is in cuffs
let fight = null;
W.firefight = (count, x, z, name, o = {}) => new Promise(done => {
  const list = [];
  for (let i = 0; i < count; i++) { const p = o.at?.[i] || [x + i * 3.2 - (count - 1) * 1.6, z + (i % 2) * 2]; list.push(spawnHostile(p[0], p[1], { ...o, name: count > 1 ? `${name} ${i + 1}` : name, story: true, charge: 'story' })); }
  const goal = { x: list[0].x, z: list[0].z, name, direct: true, h: 2.2 };
  Guide.setGoal(goal); G.busy = true;
  if (!zone) Crowd.panic(x, z, 70);
  fight = { list, goal };
  const iv = setInterval(() => {
    const open = list.filter(q => q.st !== 'cuffed');
    if (fight?.retreat) { fight.retreat = false; toast('現場へ戻れ。犯人はまだ残っている。', 'radio'); }
    if (open[0]) { goal.x = open[0].x; goal.z = open[0].z; beam.visible = true; beam.position.set(goal.x, 45, goal.z); ring.visible = false; }
    $('meter').hidden = false; $('meterL').textContent = `${name} 残り ${open.length}名`; $('meterV').style.width = (1 - open.length / list.length) * 100 + '%'; $('meterV').style.background = '#f2b441';
    if (!open.length) {
      clearInterval(iv); fight = null; G.busy = false; $('meter').hidden = true; beam.visible = false; Guide.setGoal(null);
      toast('応援の警官が容疑者を連行していく。', 'radio', 4000);
      setTimeout(() => list.forEach(removeHostile), 1800);
      done();
    }
  }, 150);
});
W.debugHostiles = hostiles;
// ---------- Your car: colour, model and engine ----------
W.setCar = (color, type = 'sedan', engine = 0) => {
  const old = car.mesh, door = car.door;
  car.mesh = makeCar(color, type); car.mesh.position.copy(old.position); car.mesh.rotation.copy(old.rotation);
  old.userData.body.remove(door); car.mesh.userData.body.add(door);
  door.children[0].material = new THREE.MeshLambertMaterial({ color });
  scene.remove(old); scene.add(car.mesh);
  TUNE.max = 33 + engine * 4; TUNE.accel = 10.5 + engine * 1.6;
};
// ---------- Collectibles: things you notice on the pavement ----------
const loot = [];
const paperGeo = new THREE.BoxGeometry(.42, .03, .3), paperMat = new THREE.MeshLambertMaterial({ color: '#efe6d2' }), fileMat = new THREE.MeshLambertMaterial({ color: '#c9a246' });
W.placeLoot = list => {
  for (const l of loot) l.m.parent?.remove(l.m), l.g.parent?.remove(l.g);
  loot.length = 0;
  for (const it of list) {
    const m = new THREE.Mesh(paperGeo, it.kind === 'file' ? fileMat : paperMat); m.position.set(it.x, groundAt(it.x, it.z) + .03, it.z); m.rotation.y = it.x * 3.1;
    const g = new THREE.Mesh(glintGeo, glintMat.clone()); g.position.set(it.x, groundAt(it.x, it.z) + .45, it.z);
    scene.add(m, g); loot.push({ ...it, m, g });
  }
};
function lootTick(dt) {
  if (zone || P1.inCar || !loot.length) return '';
  const t = performance.now() / 1000; let txt = '';
  for (let i = loot.length - 1; i >= 0; i--) {
    const l = loot[i], d = Math.hypot(P1.x - l.x, P1.z - l.z);
    if (d > 30) { l.g.material.opacity = 0; continue; }
    const near = clamp(1 - (d - 4) / 18, 0, 1);
    l.g.material.opacity = near * (.5 + .5 * Math.sin(t * 6 + l.x)); l.g.scale.setScalar(1 + near + Math.sin(t * 6) * .3); l.g.rotation.y += dt * 3;
    if (d < 1.8) { txt = l.kind === 'file' ? '[E] 古いファイルを拾う' : '[E] 新聞を拾う'; if (input.hit.KeyE) { l.m.parent?.remove(l.m); l.g.parent?.remove(l.g); loot.splice(i, 1); W.emote('crouch', .6); W.onLoot?.(l); txt = ''; } }
  }
  return txt;
}
// ---------- Patrol time trial: drive through every checkpoint ----------
let trial = null;
W.timeTrial = pts => new Promise(done => {
  const gates = pts.map(([x, z]) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(5.2, .35, 6, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, .4), toneMapped: false }));
    m.position.set(x, 4, z); scene.add(m); return m;
  });
  trial = { pts, gates, i: 0, t: -3, done };
  G.busy = true; $('meter').hidden = false;
});
function trialTick(dt) {
  if (!trial) return;
  const T = trial; T.t += dt;
  if (T.t < 0) { $('meterL').textContent = `スタートまで ${Math.ceil(-T.t)}`; $('meterV').style.width = '0%'; car.vx = car.vz = car.v = 0; return; }
  const [x, z] = T.pts[T.i], d = Math.hypot(car.x - x, car.z - z);
  T.gates.forEach((g, k) => { g.visible = k >= T.i; g.rotation.y += dt * (k === T.i ? 1.4 : .3); g.scale.setScalar(k === T.i ? 1 : .7); });
  Guide.setGoal({ x, z, name: `チェックポイント ${T.i + 1}`, direct: false, h: 3 });
  $('meterL').textContent = `チェックポイント ${T.i + 1} / ${T.pts.length}   ${T.t.toFixed(1)}秒`; $('meterV').style.width = T.i / T.pts.length * 100 + '%'; $('meterV').style.background = '#6fd8ff';
  if (d < 7.5 && P1.inCar) {
    sfx.good(); T.i++;
    if (T.i >= T.pts.length) { const time = T.t; T.gates.forEach(g => scene.remove(g)); trial = null; G.busy = false; $('meter').hidden = true; Guide.setGoal(null); T.done(time); }
  }
  if (T.t > 240 || input.hit.Backspace) { T.gates.forEach(g => scene.remove(g)); trial = null; G.busy = false; $('meter').hidden = true; Guide.setGoal(null); T.done(null); }
}
W.roadPoint = (a, b) => ({ x: nodeC(a), z: nodeC(b) });
W.carAt = (x, z, yaw) => { car.x = x; car.z = z; car.yaw = yaw; resetCar(); };
W.sitInCar = () => { P1.inCar = true; P1.enter = null; car.vx = car.vz = car.v = 0; cam.yaw = car.yaw; W.snapCam(); };
// ---------- Free-order points, search areas and street props ----------
let poi = null, poiMarks = [], area = null, areaRing = null;
const poiGeo = new THREE.OctahedronGeometry(.16, 0), poiMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.8, .45), toneMapped: false, fog: false, transparent: true, opacity: .9 });
const glintMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.8, 2.2), toneMapped: false, transparent: true, opacity: .0, depthWrite: false });
const glintGeo = new THREE.OctahedronGeometry(.09, 0);
function poiClear() { poiMarks.forEach(m => m.parent?.remove(m)); poiMarks = []; poi = null; }
// pts: [{ x, z, label, name, hidden (a glint you only see up close), r }]; resolves with the index chosen
W.anyOf = pts => new Promise(res => {
  poiClear(); poi = { pts, res };
  const inRoom = zone && !zone.outdoor, sc = curScene();
  for (const p of pts) {
    p.scene = sc;
    if (p.off || p.plain) continue;
    const m = new THREE.Mesh(p.hidden ? glintGeo : poiGeo, p.hidden ? glintMat.clone() : poiMat);
    if (!p.hidden) m.scale.setScalar(inRoom ? 1 : 3.2);
    m.position.set(p.x, p.hidden ? groundAt(p.x, p.z) + .25 : inRoom ? 2.15 : 5.5, p.z); m.userData.p = p;
    sc.add(m); poiMarks.push(m);
  }
});
W.cancelAnyOf = () => poiClear();
W.poiDebug = () => poi;
// The route arrows only ever point to the lead you chose
W.poiNav = p => { if (!p) { Guide.setGoal(null); return; } Guide.setGoal({ x: p.x, z: p.z, name: p.name || p.label, direct: !!p.direct, h: 2.2 }); };
// A search area: route to its edge, then you are on your own
W.searchArea = a => {
  area = a;
  if (areaRing) { areaRing.parent?.remove(areaRing); areaRing = null; }
  if (!a) { Guide.setGoal(null); return; }
  areaRing = new THREE.Mesh(new THREE.RingGeometry(a.r - .5, a.r, 64), new THREE.MeshBasicMaterial({ color: '#ffc531', transparent: true, opacity: .35, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  areaRing.rotation.x = -Math.PI / 2; areaRing.position.set(a.x, .25, a.z); scene.add(areaRing);
  a.inside = false;
};
function poiTick(dt) {
  const t = performance.now() / 1000;
  for (const m of poiMarks) {
    const p = m.userData.p;
    if (p.hidden) {
      const d = Math.hypot(P1.x - p.x, P1.z - p.z), near = clamp(1 - (d - 3) / 7, 0, 1);
      m.material.opacity = near * (.55 + .45 * Math.sin(t * 7 + p.x));
      m.scale.setScalar(.8 + near * .9 + Math.sin(t * 7) * .25); m.rotation.y += dt * 3;
    } else { m.rotation.y += dt * 2; m.position.y += Math.sin(t * 2.4 + p.x) * .002; }
  }
  if (area && !zone) {
    const d = Math.hypot(W.px() - area.x, W.pz() - area.z), inside = d < area.r;
    if (inside !== area.inside) {
      area.inside = inside;
      if (inside) { Guide.setGoal(null); toast(area.enter || 'このあたりのはずだ。光るものや、話を聞けそうな人を探そう。', 'good', 5000); }
      else Guide.setGoal({ x: area.x, z: area.z, name: area.name, direct: false, h: 2.2 });
    }
    areaRing.material.opacity = .22 + Math.sin(t * 2) * .08;
  }
}
// A random spot on the pavement near (x, z), clear of walls
W.walkSpot = (x, z, r, rnd = Math.random) => {
  for (let i = 0; i < 80; i++) {
    const a = rnd() * 6.283, d = r * (.35 + rnd() * .65), p = { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d };
    if (!onWalk(p.x, p.z)) continue;
    const q = { ...p }; if (cityCol.push(q, .8)) continue;
    return p;
  }
  return { x, z };
};
W.groundAt = (x, z) => groundAt(x, z);
// Shipping crates for a gunfight: solid, waist-to-chest high, good to hide behind
const crateMat = [new THREE.MeshLambertMaterial({ color: '#7a5a36' }), new THREE.MeshLambertMaterial({ color: '#4f5d63' }), new THREE.MeshLambertMaterial({ color: '#8a3b2c' })];
const placedCrates = new Set();
W.crates = list => {
  for (const [x, z, w, d, h] of list) {
    const k = `${x},${z}`; if (placedCrates.has(k)) continue; placedCrates.add(k);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), crateMat[placedCrates.size % 3]); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true;
    scene.add(m); cityCol.add(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, h);
  }
};
W.coverTip = () => { if (tut.coverTip) return; tut.coverTip = 1; toast('物陰に入った。しゃがんでいる間は弾がほとんど当たらない。[R] で顔を出して撃ち、[C] で離れる。', 'good', 6500); };
Inv.onChange = () => { hudKey = '#'; };

W.probe = tut;
W.inCar = () => P1.inCar;
W.mapOpen = () => Guide.isMapOpen();
W.scene = scene;
W.debug = { Crowd, car, P1, cam, tut, getTail: () => tail, getTarget: () => target };
