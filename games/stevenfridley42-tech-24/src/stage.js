import { THREE, G, camera, Batch, sign, damp, angDamp, clamp, lerp } from './core.js';
import { makeHuman, charLook, gait, legsGait, sitPose } from './actors.js';
import { cine, setSayHook } from './ui.js';

// Hand-built 1984 sets with blocking, gestures and film-style coverage.
const sets = {};
function room(b, wall, floor, ceil = '#d9d5c7') {
  b.base(0, -.1, 0, 15, .1, 12, floor);
  b.base(0, 3.3, 0, 15, .12, 12, ceil);
  for (let x = -7; x <= 7; x += 2) b.base(x, 3.27, 0, .025, .03, 12, '#aaa698');
  for (let z = -5; z <= 5; z += 2) b.base(0, 3.27, z, 15, .03, .025, '#aaa698');
  b.base(0, 0, -6, 15, 3.3, .12, wall); b.base(0, 0, 6, 15, 3.3, .12, wall);
  b.base(-7.5, 0, 0, .12, 3.3, 12, wall); b.base(7.5, 0, 0, .12, 3.3, 12, wall);
  b.base(0, 0, 5.92, 1.72, 2.58, .05, '#2d2118');
  b.base(0, 0, -5.92, 15, .16, .04, '#4a3524'); b.base(-7.42, 0, 0, .04, .16, 12, '#4a3524'); b.base(7.42, 0, 0, .04, .16, 12, '#4a3524');
}
function windowBack(s, b, x, z, w) {
  const out = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.95), new THREE.MeshBasicMaterial({ map: streetView(), color: new THREE.Color().setScalar(.8) }));
  out.position.set(x, 1.72, z + .03); s.add(out);
  b.base(x, .68, z, w + .16, .08, .1, '#6c4a2d'); b.base(x, 2.7, z, w + .16, .08, .1, '#6c4a2d');
  for (let i = -1; i <= 1; i++) b.base(x + i * w / 2, .7, z, .07, 2, .1, '#6c4a2d');
  b.base(x, .6, z + .08, w + .3, .05, .22, '#7d5836');
}
let streetTex = null;
function streetView() {
  if (streetTex) return streetTex;
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, '#a9d3dc'); g.addColorStop(1, '#ffe2b4'); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  const W = ['#a65a3f', '#c58f5e', '#7f4e3a', '#d6bd8c', '#66857c'];
  for (let i = 0; i < 9; i++) {
    const h = 70 + (i * 37) % 90, bx = i * 60 - 12; x.fillStyle = W[i % 5]; x.fillRect(bx, 190 - h, 58, h);
    x.fillStyle = '#3c5a68'; for (let a = 0; a < 3; a++) for (let q = 0; q < Math.floor(h / 26); q++) x.fillRect(bx + 7 + a * 17, 197 - h + q * 25, 10, 13);
  }
  x.fillStyle = '#6f8f4a'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(60 + i * 130, 160, 34, 0, 7); x.fill(); }
  x.fillStyle = '#bdb299'; x.fillRect(0, 190, 512, 16); x.fillStyle = '#4d4a45'; x.fillRect(0, 206, 512, 50);
  x.fillStyle = '#c9a860'; x.fillRect(320, 212, 80, 22); x.fillStyle = '#a9543a'; x.fillRect(90, 216, 86, 22);
  streetTex = new THREE.CanvasTexture(c); streetTex.colorSpace = THREE.SRGBColorSpace;
  return streetTex;
}
function pendant(s, x, y, z, color = '#ffd28a', power = 3.2) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(.28, .22, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.7), side: THREE.DoubleSide }));
  m.position.set(x, y, z); s.add(m);
  const l = new THREE.PointLight('#ffc77d', power, 7, 1.6); l.position.set(x, y - .25, z); s.add(l);
}
function glowPanel(s, x, y, z, w, h, color, ry = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.5) }));
  m.position.set(x, y, z); m.rotation.y = ry; s.add(m);
}
const SIGN = o => ({ font: '800 58px Arial', ...o });
function rotaryPhone(b, x, y, z) {
  b.base(x, y, z, .24, .08, .22, '#20201f'); b.base(x, y + .08, z + .02, .16, .05, .16, '#2a2a28');
  b.geo(new THREE.CylinderGeometry(.065, .065, .012, 10), '#d8d0ba', x, y + .135, z + .03);
  b.box(x, y + .18, z - .03, .26, .035, .05, '#20201f');
}
function typewriter(b, x, y, z) {
  b.base(x, y, z, .46, .1, .34, '#4c5a50'); b.base(x, y + .1, z - .08, .46, .1, .16, '#3f4c44');
  b.box(x, y + .25, z - .12, .34, .012, .16, '#f4efe4');
  for (let i = 0; i < 3; i++) b.base(x, y + .1, z + .05 + i * .035, .36, .012, .018, '#d8d0ba');
}
function crt(b, x, y, z, screen = '#123d2c') {
  b.base(x, y, z, .5, .4, .46, '#d6cdb6'); b.base(x, y + .05, z + .235, .38, .3, .012, screen);
  b.base(x, y - .06, z + .02, .55, .06, .5, '#c6bda6');
}
// Beige terminal facing -x, so you look straight at its glowing screen
function crtSide(s, b, x, y, z) {
  b.base(x + .05, y, z, .46, .4, .5, '#d6cdb6'); b.base(x + .05, y - .06, z, .5, .06, .55, '#c6bda6');
  b.base(x - .2, y, z, .02, .04, .5, '#bdb4a0'); b.base(x - .36, y - .06, z, .18, .03, .44, '#d8d0ba');
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.38, .28), new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, 1.3, .45) }));
  scr.position.set(x - .185, y + .2, z); scr.rotation.y = -Math.PI / 2; s.add(scr);
  const txt = new THREE.Mesh(new THREE.PlaneGeometry(.3, .02), new THREE.MeshBasicMaterial({ color: '#d9ffd0' }));
  for (let i = 0; i < 5; i++) { const t = txt.clone(); t.scale.x = .4 + (i * 37 % 6) / 10; t.position.set(x - .19, y + .3 - i * .045, z + .02); t.rotation.y = -Math.PI / 2; s.add(t); }
}
function makeSet(kind) {
  const s = new THREE.Scene(), b = new Batch();
  s.background = new THREE.Color('#2a2118');
  s.add(new THREE.HemisphereLight('#fff4e2', '#d8bd96', 2.2));
  const key = new THREE.DirectionalLight('#ffe0b2', 2.2); key.position.set(-3, 5, 4); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.normalBias = .03; key.shadow.bias = -.0005; Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 }); s.add(key);
  if (kind === 'diner') {
    room(b, '#c49a68', '#a56f45');
    for (let x = -7; x < 7; x += .8) for (let z = -5.6; z < 6; z += .8) if ((Math.round(x / .8) + Math.round(z / .8)) % 2 === 0) b.base(x + .4, 0, z, .8, .008, .8, '#e7dcc0');
    b.base(0, .95, -5.9, 15, .08, .03, '#b83a2c');
    windowBack(s, b, -2.7, -5.9, 4.8); windowBack(s, b, 3.2, -5.9, 3.6);
    for (const bz of [-.8, -3.9]) {
      b.base(0, 0, bz, .14, .74, .14, '#8d8a80'); b.base(0, .74, bz, 1.12, .05, 1.3, '#d9c69b'); b.base(0, .735, bz, 1.16, .025, 1.34, '#b8b4a8');
      for (const q of [-1, 1]) { b.base(q * 1.4, 0, bz, .72, .4, 1.95, '#6d3a26'); b.base(q * 1.4, .4, bz, .76, .08, 2, '#b5372d'); b.base(q * 1.8, 0, bz, .16, 1.3, 2, '#b5372d'); b.base(q * 1.9, 1.3, bz, .06, .05, 2, '#d8d2c4'); }
    }
    b.geo(new THREE.CylinderGeometry(.045, .038, .11, 8), '#e7dfcd', -.24, .85, -.62); b.geo(new THREE.CylinderGeometry(.045, .038, .11, 8), '#e7dfcd', .25, .85, -1.02);
    b.geo(new THREE.CylinderGeometry(.13, .13, .02, 10), '#e7dfcd', -.26, .8, -1.05); b.base(0, .79, -.42, .13, .16, .1, '#c7c2b3'); b.geo(new THREE.CylinderGeometry(.03, .04, .17, 6), '#b92f24', .12, .875, -.42);
    b.base(5.8, 0, 1, 1, 1.05, 7, '#8b5736'); b.base(5.7, 1.05, 1, 1.25, .07, 7.2, '#d8c49b'); b.base(5.17, .85, 1, .02, .05, 7, '#c0bdb0');
    for (let z = -1.4; z <= 3.4; z += 1.2) { b.geo(new THREE.CylinderGeometry(.035, .05, .62, 6), '#a9a79d', 4.8, .31, z); b.geo(new THREE.CylinderGeometry(.22, .22, .08, 9), '#b5372d', 4.8, .65, z); }
    for (let z = -2; z <= 4; z += .5) b.base(7.2, 1.45 + (Math.round(z * 2) % 3) * .3, z, .2, .22, .28, ['#c8432f', '#e0b24a', '#3d7f78', '#efe6d0'][Math.abs(Math.round(z * 2)) % 4]);
    b.base(7.1, 1.35, 1, .3, .04, 6.2, '#6d472c'); b.base(7.1, 1.95, 1, .3, .04, 6.2, '#6d472c');
    // Jukebox
    b.base(-6.8, 0, 3, .7, 1.45, 1.1, '#7a2c52'); b.geo(new THREE.CylinderGeometry(.55, .55, .7, 12, 1, false, 0, Math.PI), '#d9417f', -6.8, 1.45, 3, 1, 1, 1, 0, 0, Math.PI / 2);
    glowPanel(s, -6.44, .95, 3, .75, .55, '#ffcf6a', Math.PI / 2);
    pendant(s, 0, 2.55, -.8); pendant(s, 0, 2.55, -3.9, '#ffd28a', 2.4); pendant(s, 4.5, 2.75, 1.2, '#ffd28a', 2);
    s.add(sign('fresh COFFEE 25¢', 7.38, 2.45, -1.7, -Math.PI / 2, 2.8, .7, { bg: '#b83a2c', font: '700 58px Georgia,serif' }));
    s.add(sign('TODAY: MEATLOAF $2.95', -7.42, 2.3, -1.2, Math.PI / 2, 3.2, .55, { bg: '#2d2b27', font: '700 40px Courier New' }));
  } else if (kind === 'office') {
    room(b, '#b8a785', '#6e6a58');
    for (let x = -7.4; x < 7.4; x += .34) b.base(x, .16, -5.93, .17, 1.05, .02, '#8d6a42');
    b.base(0, 1.2, -5.93, 15, .05, .03, '#5a3f28');
    windowBack(s, b, 0, -5.9, 5.8);
    b.base(0, 0, -3.8, 3.1, .78, 1.1, '#6d472c'); b.base(0, .78, -3.8, 3.3, .07, 1.25, '#8c6039');
    typewriter(b, -.95, .85, -3.75); rotaryPhone(b, .95, .85, -3.65); b.base(.2, .85, -3.6, .34, .1, .46, '#d8cfb8'); b.base(.22, .95, -3.6, .3, .012, .42, '#c44a34');
    b.geo(new THREE.CylinderGeometry(.05, .04, .1, 8), '#d8d0ba', -.3, .9, -3.45);
    for (const x of [3.8, 4.5, 5.2, 5.9]) { b.base(x, 0, -5.45, .62, 1.75, .7, '#6d7768'); for (let q = 0; q < 4; q++) { b.base(x, .12 + q * .41, -5.09, .54, .34, .02, '#7b8675'); b.base(x, .27 + q * .41, -5.07, .14, .03, .03, '#c8c3b4'); } }
    // Evidence corkboard
    b.base(-5.2, 1, -5.88, 3.3, 1.7, .06, '#70522f'); b.base(-5.2, 1, -5.85, 3.42, 1.8, .03, '#4d3722');
    const pins = [];
    for (let i = 0; i < 9; i++) { const x = -6.5 + (i % 5) * .62 + (i % 2) * .08, y = 1.2 + (i % 3) * .48; b.base(x, y, -5.83, .36, .32, .012, i % 3 ? '#efe6d0' : '#d9c79c'); b.box(x, y + .29, -5.815, .035, .035, .02, '#c8342c'); pins.push([x, y + .29]); }
    for (let i = 0; i < pins.length - 1; i += 1) { const [x0, y0] = pins[i], [x1, y1] = pins[(i + 3) % pins.length], l = Math.hypot(x1 - x0, y1 - y0); const g = new THREE.BoxGeometry(l, .01, .006); g.rotateZ(Math.atan2(y1 - y0, x1 - x0)); b.geo(g, '#c8342c', (x0 + x1) / 2, (y0 + y1) / 2, -5.805); }
    // Bullpen desks
    for (const [x, z, f] of [[-5.3, 2.2, 1], [-5.3, 4.5, 1], [5.5, 2.5, -1]]) { b.base(x, 0, z, 1.2, .74, 1.8, '#7a5233'); b.base(x, .74, z, 1.3, .05, 1.9, '#9a6f45'); typewriter(b, x, .79, z); b.base(x, .79, z + .6, .4, .14, .36, '#d8cfb8'); }
    crtSide(s, b, 5.72, .79, 3.3);
    b.base(1.1, 0, -1.5, .5, .44, .5, '#5a3e29'); b.base(1.42, .44, -1.5, .07, .52, .46, '#5a3e29');
    // Flag and wall clock
    b.base(-2.55, 0, -5.5, .05, 2.5, .05, '#c9b67a');
    for (let i = 0; i < 7; i++) b.base(-2.1, 1.45 + i * .11, -5.5, .85, .11, .02, i % 2 ? '#efe6d2' : '#b83a2f');
    b.base(-2.3, 1.87, -5.49, .42, .36, .02, '#2c4f86');
    b.geo(new THREE.CylinderGeometry(.24, .24, .03, 16), '#efe6d0', 3.2, 2.72, -5.92, 1, 1, 1, Math.PI / 2); b.box(3.2, 2.78, -5.89, .018, .12, .01, '#17140f'); b.box(3.26, 2.72, -5.89, .13, .018, .01, '#17140f');
    pendant(s, 0, 2.9, -2, '#fff0cb'); pendant(s, -4.5, 2.9, 3, '#fff0cb', 2);
    s.add(sign('HARLOW FIELD OFFICE', 0, 2.95, -5.84, 0, 3.2, .34, { bg: '#2d2b27', font: '700 42px Georgia,serif' }));
  } else if (kind === 'hall') {
    room(b, '#d8caa7', '#775233', '#e8dfc9');
    for (let x = -7.2; x <= 7.2; x += 1.2) b.base(x, .16, -5.92, .05, 1.05, .03, '#b8a67f');
    b.base(0, 1.2, -5.92, 15, .06, .03, '#a48f67');
    for (const x of [-4.8, 0, 4.8]) {
      windowBack(s, b, x, -5.9, 2.5); b.base(x + 1.7, 0, -5.8, .3, 3.3, .3, '#efe7d3');
      b.base(x - 1.42, .6, -5.82, .34, 2.4, .08, '#7d2820'); b.base(x + 1.42, .6, -5.82, .34, 2.4, .08, '#7d2820');
    }
    b.base(0, 0, -3.5, 3.5, .8, 1.2, '#51311f'); b.base(0, .8, -3.5, 3.7, .08, 1.35, '#6c452b'); b.base(0, .885, -3.5, 1.2, .012, .7, '#2f4a37');
    rotaryPhone(b, 1.3, .88, -3.45); b.base(-1.2, .88, -3.5, .36, .2, .3, '#c9a860'); b.geo(new THREE.CylinderGeometry(.05, .06, .22, 8), '#d6c36a', -.55, .99, -3.3);
    b.base(0, 0, -4.48, .62, .46, .62, '#4a2c1c'); b.base(0, .46, -4.8, .72, .85, .12, '#7d2820');
    b.base(-5.8, 0, -4.8, .1, 2.7, .1, '#bda66f'); b.base(-5.35, 1.65, -4.8, .85, 1, .05, '#2c4f86');
    b.geo(new THREE.CylinderGeometry(.42, .42, .03, 18), '#c9a84d', 0, 2.72, -5.86, 1, 1, 1, Math.PI / 2);
    for (let i = 0; i < 5; i++) b.base(3 + i * .55, 0, 5.5, .4, 1.8, .4, '#8a6240');
    for (let i = 0; i < 4; i++) { b.base(5.6, 1.6, -3 + i * .75, .4, .5, .6, '#d8cfb8'); }
    b.base(-5.3, 0, 2.3, 1.2, .74, 1.8, '#5d3b26'); typewriter(b, -5.3, .74, 2.3);
    pendant(s, 0, 2.95, -1.5, '#fff0cb');
    s.add(sign('RE-ELECT CRANE', -3.2, 2.45, -5.82, 0, 2.4, .6, { bg: '#c8342c', font: '800 58px Arial' }));
  } else if (kind === 'arcade') {
    s.background = new THREE.Color('#14101f');
    room(b, '#352b4e', '#2a2536', '#1f1a2c');
    for (let x = -7.2; x < 7.2; x += .9) for (let z = -5.6; z < 6; z += .9) b.base(x, 0, z, .4, .006, .12, ['#d93f6d', '#35a0b5', '#e7b23c', '#6e4fd0'][(Math.round(x * 3) + Math.round(z * 2) + 40) % 4]);
    const scr = ['#35e0ff', '#ff4f9a', '#ffe24f', '#68ff9a'];
    for (let i = 0; i < 7; i++) {
      const x = -5.4 + i * 1.8, c = ['#d93f6d', '#35a0b5', '#e7b23c'][i % 3];
      b.base(x, 0, -5.2, 1.2, 2.1, .9, c); b.base(x, 1.1, -4.74, .9, .72, .03, '#101018'); b.base(x, .95, -4.55, .96, .1, .36, '#222');
      b.geo(new THREE.CylinderGeometry(.028, .028, .13, 6), '#d8d0ba', x - .22, 1.1, -4.5); b.geo(new THREE.SphereGeometry(.05, 6, 4), '#d93f2f', x - .22, 1.18, -4.5);
      for (const k of [.08, .22]) b.geo(new THREE.CylinderGeometry(.04, .04, .025, 8), '#ffe24f', x + k, 1.06, -4.5);
      glowPanel(s, x, 1.47, -4.71, .78, .58, scr[i % 4]);
      glowPanel(s, x, 2.0, -4.74, 1.05, .16, c);
    }
    for (let i = 0; i < 4; i++) { const x = -4.5 + i * 3; const l = new THREE.PointLight(scr[i], 1.4, 4.5, 1.7); l.position.set(x, 1.55, -4.2); s.add(l); }
    crtSide(s, b, 6.62, 1.11, 3);
    b.base(6.6, 0, 3, 1.3, 1.05, 3.4, '#2c2438'); b.base(6.5, 1.05, 3, 1.5, .06, 3.6, '#6e4fd0');
    b.base(-7.05, .65, 1.8, .55, 2.05, 1.05, '#7b8a8c'); b.base(-6.85, 1.25, 1.8, .18, .55, .36, '#20201f');
    pendant(s, -2, 2.9, -2, '#ff8cbc', 2.2); pendant(s, 2, 2.9, -2, '#74e9ff', 2.2);
    s.add(sign('HIGH SCORE', 0, 2.75, -5.8, 0, 3.4, .48, SIGN({ bg: '#2c1c3e', fg: '#ff74a7' })));
    s.add(sign('NO FOOD OR DRINK', 7.42, 2.3, 2, -Math.PI / 2, 2.4, .38, SIGN({ bg: '#e7b23c', fg: '#2c1c3e' })));
  } else if (kind === 'bank') {
    room(b, '#d9cfb8', '#c9c1ad', '#ebe4d2');
    for (let x = -7; x < 7.4; x += 1) for (let z = -5.5; z < 6; z += 1) if ((Math.floor(x + 7) + Math.floor(z + 6)) % 2) b.base(x + .5, 0, z, 1, .008, 1, '#8e8778');
    for (const x of [-6.5, -3.2, 3.2, 6.5]) b.base(x, 0, -.8, .5, 3.3, .5, '#efe7d3');
    b.base(-2.3, 0, -3.75, 9.2, 1.08, 1.1, '#5b3a25'); b.base(-2.3, 1.08, -3.75, 9.4, .07, 1.2, '#d8c9a2');
    for (let x = -6.3; x <= 1.9; x += 2.05) { b.base(x, 1.15, -3.42, 1.7, .95, .03, '#a9c2bf'); b.base(x + 1, 1.15, -3.42, .05, 1.05, .08, '#c9a84d'); b.base(x, 2.1, -3.42, 1.8, .06, .08, '#c9a84d'); }
    b.geo(new THREE.CylinderGeometry(1.55, 1.55, .3, 18), '#8d9094', 5, 1.72, -5.82, 1, 1, 1, Math.PI / 2);
    b.geo(new THREE.CylinderGeometry(1.25, 1.25, .1, 18), '#a9acb0', 5, 1.72, -5.62, 1, 1, 1, Math.PI / 2);
    b.geo(new THREE.TorusGeometry(.38, .05, 6, 12), '#d8c47a', 5, 1.72, -5.54);
    b.base(5, 1.68, -5.53, .8, .07, .04, '#d8c47a'); b.base(5, 1.32, -5.53, .07, .8, .04, '#d8c47a');
    for (let r = 0; r < 7; r++) for (let q = 0; q < 12; q++) { const hot = r === 3 && q === 6; b.base(7.2, .18 + r * .44, -2.95 + q * .5, .24, .4, .46, hot ? '#7a4a22' : '#a9a184'); b.base(7.07, .32 + r * .44, -2.95 + q * .5, .03, .05, .1, '#3b3528'); }
    b.base(-5.5, 0, 3, 2.3, .76, 1.6, '#6c452b'); b.base(-5.5, .76, 3, 2.4, .06, 1.7, '#8c6039'); rotaryPhone(b, -6.1, .82, 3); typewriter(b, -5, .82, 3);
    for (const [x, z] of [[-2.8, 1.2], [-.4, 1.8], [1.9, 1.2]]) { b.base(x, 0, z, .3, .05, .3, '#c9a84d'); b.base(x, .05, z, .05, .92, .05, '#c9a84d'); b.geo(new THREE.SphereGeometry(.07, 6, 4), '#c9a84d', x, 1, z); }
    b.base(-1.6, .86, 1.5, 2.45, .05, .05, '#7d2820'); b.base(.75, .86, 1.5, 2.3, .05, .05, '#7d2820');
    pendant(s, -3, 2.95, .5, '#fff0cb'); pendant(s, 3, 2.95, .5, '#fff0cb');
    s.add(sign('SAFE DEPOSIT', 7.38, 3.0, 0, -Math.PI / 2, 3, .42, { bg: '#26384a', font: '700 58px Georgia,serif' }));
    s.add(sign('FIRST BANK OF HARLOW', -2.3, 2.78, -5.84, 0, 5, .5, { bg: '#26384a', w: 1024, font: '700 56px Georgia,serif' }));
  } else if (kind === 'meridian') {
    room(b, '#c8cdc4', '#6d7473', '#e2e3da');
    for (let x = -6.8; x <= -1.4; x += 1.1) { b.base(x, 0, -5.45, 1, 2.3, .95, '#d6d2c2'); b.geo(new THREE.CylinderGeometry(.28, .28, .03, 12), '#2e3235', x, 1.72, -4.96, 1, 1, 1, Math.PI / 2); b.geo(new THREE.CylinderGeometry(.14, .14, .04, 8), '#8f9498', x, 1.72, -4.95, 1, 1, 1, Math.PI / 2); for (let q = 0; q < 6; q++) b.base(x - .32 + q * .13, .75, -4.97, .07, .06, .02, q % 2 ? '#d93f2f' : '#5ee07e'); }
    for (const [x, z] of [[3.5, -4.1], [3.5, 1.95]]) { b.base(x, 0, z, 3, .74, 1.45, '#6d7768'); b.base(x, .74, z, 3.1, .05, 1.5, '#b8b4a2'); crt(b, x - .75, .85, z - .2); crt(b, x + .75, .85, z - .2, '#2a2f12'); }
    b.base(-3.7, 0, -1, 3, .74, 1.25, '#5d4a35'); b.base(-3.7, .74, -1, 3.1, .05, 1.3, '#9a7a52'); crt(b, -4.5, .85, -1.1); typewriter(b, -3.1, .79, -1); b.geo(new THREE.CylinderGeometry(.16, .12, .3, 8), '#6d7768', -2.7, .15, .15);
    b.base(1, .9, -5.9, 4.4, 1.7, .04, '#f4f1e4');
    for (let i = 0; i < 8; i++) b.base(-.9 + i * .5, 1.2 + (i * 37 % 9) * .13, -5.87, .36, .025, .01, '#2c4f86');
    pendant(s, -3, 2.95, -1.5, '#f0f6e8'); pendant(s, 3, 2.95, -1, '#f0f6e8');
    s.add(sign('MERIDIAN SYSTEMS  R&D', 1, 2.95, -5.84, 0, 4.4, .42, { bg: '#21404a', w: 1024, font: '700 54px Arial' }));
  } else if (kind === 'home') {
    room(b, '#d8c49f', '#8c6240', '#efe6d2');
    for (let x = -7.4; x < 7.4; x += .55) b.base(x, .16, -5.93, .02, 3.1, .02, '#c6ad85');
    windowBack(s, b, 6.0 - 7.5 + 7.5 - 6.0, -5.9, 3);
    b.base(0, 0, .2, 6, .01, 5, '#8c3f30'); b.base(0, .012, .2, 5.3, .01, 4.3, '#c58f5e');
    b.base(1.5, 0, .2, 1.5, .44, 2.6, '#3f6f62'); b.base(2.05, .44, .2, .4, .62, 2.6, '#35594f'); for (const q of [-1, 1]) b.base(1.5, .3, .2 + q * 1.24, 1.5, .4, .24, '#35594f');
    b.base(-.3, 0, .2, .8, .38, 1.6, '#6d472c'); b.base(-.3, .38, .2, .9, .04, 1.7, '#8c6039'); b.base(-.42, .42, .05, .34, .03, .24, '#c8432f');
    b.base(-6.7, 0, 0, 1.3, .62, 2, '#5a3a24'); b.base(-6.6, .62, 0, .92, .86, 1.15, '#3f2c1d'); b.base(-6.13, .72, 0, .02, .62, .85, '#30413f');
    for (let x = 2.3; x <= 6.2; x += .75) { b.base(x, 0, -5.65, .7, 2.2, .55, '#6c452b'); for (let q = 0; q < 4; q++) for (let n = 0; n < 5; n++) b.base(x - .24 + n * .12, .1 + q * .53, -5.36, .09, .36, .02, ['#b8402f', '#d6a33e', '#3b6f77', '#e0d7c2', '#6d4a7c'][(n + q * 2) % 5]); }
    b.base(3.6, 2.2, -5.5, .36, .34, .06, '#c9a84d'); b.base(3.6, 2.25, -5.46, .26, .24, .01, '#7fa6b5');
    b.base(-3, 1.15, -5.88, 1.7, 1.25, .05, '#6c452b'); b.base(-3, 1.22, -5.85, 1.5, 1.08, .012, '#b86a45'); b.geo(new THREE.CircleGeometry(.3, 12), '#f2c05a', -3, 1.88, -5.83);
    b.base(6.2, 0, 3, 2, .74, 1.9, '#7a5233'); b.base(6.2, .74, 3, 2.1, .05, 2, '#9a6f45'); rotaryPhone(b, 6.5, .79, 3.4); b.base(5.95, .79, 2.6, .5, .14, .4, '#d8cfb8');
    pendant(s, 0, 2.85, .2, '#ffd9a0', 3);
  } else if (kind === 'motel') {
    room(b, '#8d8a5e', '#5c5038', '#c8bd9d');
    for (let x = -7.4; x < 7.4; x += .8) b.base(x, .16, -5.93, .28, 3.1, .02, '#7f7c52');
    b.base(-5.2, 0, -.8, 3.2, .34, 2.4, '#3a3026'); b.base(-5.2, .34, -.8, 3.2, .24, 2.4, '#d8cfb8'); b.base(-5.2, .58, -.5, 3.25, .08, 1.9, '#8c3f30');
    for (const q of [-.55, .55]) b.base(-6.35, .6, -.8 + q, .55, .13, .9, '#efe8d8'); b.base(-6.95, 0, -.8, .12, 1.3, 2.4, '#5a3a24');
    b.base(3.5, 0, -5.55, 3, .86, .75, '#5f4a30'); b.base(3.5, .86, -5.55, 3.05, .05, .8, '#7b6240'); b.base(3.5, .92, -5.55, 1.05, .78, .62, '#2e2822'); b.base(3.5, 1.04, -5.23, .78, .55, .02, '#3a5150');
    b.base(5.4, 0, 2, 1.6, .74, 1.6, '#6d4a2c'); b.base(5.4, .74, 2, 1.68, .05, 1.68, '#8c6039'); b.base(5.3, .79, 2, .34, .004, .46, '#f4f1e4');
    b.base(-2.9, 0, 1.3, 1.25, .36, .85, '#3e5a70'); b.base(-2.9, .18, 1.72, .3, .05, .03, '#c9a84d');
    b.base(7.4, 0, -2.2, .04, 2.4, 1.3, '#6d5a3c'); windowBack(s, b, -2, -5.9, 2.8);
    pendant(s, -1, 2.85, 0, '#ffcf8a', 2.6);
    s.add(sign('NO VACANCY', -2, 2.95, -5.84, 0, 2, .3, { bg: '#2d2b27', fg: '#ff4f6d', font: '700 60px Arial' }));
  } else if (kind === 'gun') {
    room(b, '#6e5a42', '#4e4438', '#b5aa92');
    for (let x = -7.2; x <= 7.2; x += .95) b.base(x, .16, -5.88, .85, 3.08, .04, '#7a6348');
    b.base(0, 0, -3.45, 10, .95, .9, '#40362b'); b.base(0, .95, -3.45, 10.1, .05, .95, '#b8b4a2');
    for (let i = 0; i < 10; i++) { b.base(-4.3 + i * .95, .96, -3.45, .6, .03, .3, '#20201f'); b.base(-4.1 + i * .95, .99, -3.5, .3, .05, .05, '#46494e'); }
    for (let r = 0; r < 3; r++) for (let i = 0; i < 11; i++) { const y = 1.15 + r * .62, x = -5.4 + i * 1.08; b.base(x, y, -5.8, 1, .05, .05, '#3a2c20'); b.base(x, y + .18, -5.78, .85, .06, .04, '#26272a'); b.base(x + .3, y + .15, -5.77, .4, .1, .05, '#6d4526'); }
    for (const q of [-1, 1]) { b.base(q * 6.9, 0, 0, 1.1, 1, 5, '#4a3e30'); for (let i = 0; i < 8; i++) b.base(q * 6.6, 1, -2.1 + i * .6, .36, .34, .46, ['#7d2820', '#c8862f', '#3f5f43'][i % 3]); }
    for (const x of [-3.5, 3.5]) { b.base(x, 1.4, 5.9, 1, 1.5, .03, '#efe6d2'); b.geo(new THREE.CircleGeometry(.14, 10), '#1d2a3c', x, 2.45, 5.87); b.base(x, 1.45, 5.87, .46, .85, .01, '#1d2a3c'); }
    pendant(s, -2.5, 2.95, -1, '#ffe3b0', 2.8); pendant(s, 2.5, 2.95, -1, '#ffe3b0', 2.8);
    s.add(sign("SAL'S GUNS & AMMO", 0, 3, -5.8, 0, 4, .42, { bg: '#1f2a22', fg: '#e9c455' }));
  } else {
    // Character studio: height-chart lineup wall at the Bureau
    s.background = new THREE.Color('#6f6a54');
    room(b, '#c6b68f', '#745b3d');
    b.base(0, 0, -5.9, 6, 2.6, .05, '#d8cba6');
    for (let y = 0; y < 2.6; y += .3) b.base(0, y, -5.82, 6, .012, .012, '#8a7c5e');
    pendant(s, 0, 3, -1, '#fff0cb');
  }
  s.add(b.build()); return s;
}

// Upper-body poses: [armX, armZ] for each arm, forearm bend, lean, head
const POSES = {
  rest:    { aR: [.03, -.08], fR: -.22, aL: [.03, .08], fL: -.22 },
  table:   { aR: [-.62, -.1], fR: -.92, aL: [-.62, .1], fL: -.92 },
  open:    { aR: [-.78, -.3], fR: -1.1, aL: [.03, .08], fL: -.25 },
  both:    { aR: [-.62, -.34], fR: -1.2, aL: [-.62, .34], fL: -1.2 },
  point:   { aR: [-1.38, .05], fR: -.1, aL: [.05, .08], fL: -.25, lean: .06 },
  shrug:   { aR: [-.22, -.52], fR: -1.62, aL: [-.22, .52], fL: -1.62, head: [.06, 0], tilt: .09 },
  fold:    { aR: [-.36, .3], fR: -1.72, aL: [-.42, -.3], fL: -1.68, lean: -.035 },
  chin:    { aR: [-.74, .1], fR: -2.32, aL: [-.4, -.28], fL: -1.66, head: [.1, .14], tilt: .05 },
  hip:     { aR: [.08, -.1], fR: -.28, aL: [.14, .62], fL: -1.55, tilt: -.05 },
  hips:    { aR: [.14, -.62], fR: -1.55, aL: [.14, .62], fL: -1.55, lean: -.04 },
  sip:     { aR: [-.82, -.08], fR: -2.28, aL: [-.5, .1], fL: -.9, head: [-.12, 0] },
  down:    { aR: [.03, -.08], fR: -.3, aL: [.03, .08], fL: -.3, head: [.34, -.12], lean: .05 },
  away:    { aR: [.03, -.1], fR: -.5, aL: [.03, .1], fL: -.2, head: [.04, .62] },
  plead:   { aR: [-.82, -.16], fR: -1.42, aL: [-.82, .16], fL: -1.42, lean: .08 },
  type:    { aR: [-.76, -.08], fR: -.86, aL: [-.76, .08], fL: -.86, head: [.22, 0], lean: .08 },
  play:    { aR: [-.86, -.14], fR: -.62, aL: [-.86, .14], fL: -.62, head: [-.06, 0], lean: .06 },
  read:    { aR: [-.78, -.12], fR: -1.42, aL: [-.78, .12], fL: -1.42, head: [.28, 0] },
};
const CHATTER = ['open', 'both', 'open', 'hip', 'chin', 'shrug', 'hips', 'point'];

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
function mkActor(look, c, name) {
  const h = makeHuman(look);
  const a = {
    h, name, x: c.x, z: c.z, yaw: c.yaw ?? 0, tYaw: c.yaw ?? 0, pose: c.pose || 'stand', endPose: c.pose || 'stand', endYaw: c.yaw ?? 0,
    path: c.path ? c.path.map(p => [...p]) : [], loop: c.loop ? c.loop.map(p => [...p]) : null, wait: 0, delay: c.delay || 0, base: c.base || 'rest', act: c.act || null,
    gesture: null, gT: 0, gDur: 0, nod: 0, shake: 0, phase: Math.random() * 6, look: null, talk: 0, blink: 1 + Math.random() * 3, blinkT: 0, t: Math.random() * 9, face: c.face !== false,
    s: { aRx: 0, aRz: -.08, fR: -.2, aLx: 0, aLz: .08, fL: -.2, lean: 0, hx: 0, hy: 0, tilt: 0 },
  };
  if (c.path?.length) { a.endPose = c.pose || 'stand'; a.endYaw = c.yaw ?? 0; a.pose = 'walk'; const f = c.from; a.x = f[0]; a.z = f[1]; a.yaw = a.tYaw = c.fromYaw ?? 0; }
  h.position.set(a.x, 0, a.z); h.rotation.y = a.yaw;
  return a;
}
function poseActor(a, dt, time) {
  const h = a.h, p = h.userData.parts;
  a.t += dt;
  // Walking blocking and looping background extras
  if (a.delay > 0) a.delay -= dt;
  else if (a.path.length) {
    const q = a.path[0], dx = q[0] - a.x, dz = q[1] - a.z, d = Math.hypot(dx, dz);
    if (d < .07) { a.path.shift(); if (!a.path.length) { a.pose = a.endPose; a.tYaw = a.endYaw; if (a.loop) a.wait = 2 + Math.random() * 3; } }
    else { const sp = Math.min(1.5, d * 2.6 + .3); a.x += dx / d * sp * dt; a.z += dz / d * sp * dt; a.tYaw = Math.atan2(dx, dz); a.phase += sp * dt * 3.85; a.pose = 'walk'; }
  } else if (a.loop) {
    a.wait -= dt;
    if (a.wait <= 0) { a.loop.push(a.loop.shift()); a.path = [[...a.loop[0]]]; a.endPose = 'stand'; a.endYaw = a.yaw; }
  }
  // Characters turn their body toward whoever they're talking to
  const L = a.look;
  let headY = 0;
  if (L) {
    const ang = Math.atan2(L.x - a.x, L.z - a.z), off = wrap(ang - a.yaw);
    if (a.pose === 'stand' && a.face && Math.abs(off) > .55) a.tYaw = ang;
    headY = clamp(off, -1.05, 1.05);
  }
  a.yaw = angDamp(a.yaw, a.tYaw, 6.5, dt);
  h.position.set(a.x, 0, a.z); h.rotation.y = a.yaw;

  // Pick the upper-body target
  if (a.gesture && (a.gT += dt) > a.gDur) a.gesture = null;
  if (a.act && !a.gesture && a.pose !== 'walk') {
    a.wait2 = (a.wait2 ?? 2) - dt;
    if (a.act === 'eat' && a.wait2 < 0) { Stage.gest(a, 'sip', 1.4); a.wait2 = 3 + Math.random() * 4; }
    if (a.act === 'talk' && a.wait2 < 0) { Stage.gest(a, CHATTER[Math.floor(Math.random() * CHATTER.length)], 1.5); a.wait2 = 1.5 + Math.random() * 2.5; }
  }
  const base = POSES[a.act === 'type' || a.act === 'play' || a.act === 'read' ? a.act : a.base] || POSES.rest;
  const P = a.gesture ? POSES[a.gesture] : base, k = 8.5, s = a.s;
  s.aRx = damp(s.aRx, P.aR[0], k, dt); s.aRz = damp(s.aRz, P.aR[1], k, dt); s.fR = damp(s.fR, P.fR, k, dt);
  s.aLx = damp(s.aLx, P.aL[0], k, dt); s.aLz = damp(s.aLz, P.aL[1], k, dt); s.fL = damp(s.fL, P.fL, k, dt);
  s.lean = damp(s.lean, P.lean || 0, 5, dt); s.tilt = damp(s.tilt, P.tilt || 0, 5, dt);
  s.hx = damp(s.hx, (P.head?.[0] || 0), 6, dt); s.hy = damp(s.hy, headY + (P.head?.[1] || 0), 7, dt);

  if (a.pose === 'walk') { gait(h, a.phase, 1, .12, { look: headY * .6 }); blinkMouth(a, p, dt, time); return; }
  if (a.pose === 'sit') sitPose(h); else legsGait(h, a.phase, 0);

  const live = Math.sin(time * 1.55 + a.t) * .012;
  let wR = 0, wL = 0, fw = 0;
  if (a.act === 'type' && !a.gesture) { wR = Math.sin(time * 15 + a.t) * .05; wL = Math.sin(time * 13 + a.t * 2) * .05; }
  if (a.act === 'play' && !a.gesture) { wR = Math.sin(time * 9 + a.t) * .08; wL = Math.sin(time * 6.5 + a.t) * .06; }
  if (a.talk > 0 && a.gesture) fw = Math.sin(time * 5.7 + a.t) * .1;   // beat gestures while speaking
  p.armR.rotation.set(s.aRx + live + wR + fw * .5, 0, s.aRz); p.foreR.rotation.x = s.fR + fw;
  p.armL.rotation.set(s.aLx - live + wL, 0, s.aLz); p.foreL.rotation.x = s.fL;
  const sway = a.pose === 'sit' ? 0 : Math.sin(time * .62 + a.t) * .022;
  p.body.rotation.set(s.lean + Math.sin(time * 1.55 + a.t) * .008, Math.sin(time * .47 + a.t) * .03, s.tilt * .4 + sway);

  a.nod = Math.max(0, a.nod - dt); a.shake = Math.max(0, a.shake - dt);
  const nod = a.nod > 0 ? Math.sin(a.nod * 11) * .13 * Math.min(1, a.nod * 2) : 0;
  const shake = a.shake > 0 ? Math.sin(a.shake * 12) * .2 * Math.min(1, a.shake * 2) : 0;
  const talkBob = a.talk > 0 ? Math.sin(time * 6.3 + a.t) * .022 : 0;
  p.head.rotation.set(s.hx + nod + talkBob + Math.sin(time * .53 + a.t) * .018, s.hy + shake + Math.sin(time * .37 + a.t) * .035, s.tilt);
  blinkMouth(a, p, dt, time);
}
function blinkMouth(a, p, dt, time) {
  a.blink -= dt;
  if (a.blink < 0) { a.blinkT = .13; a.blink = 1.6 + Math.random() * 3.6; }
  a.blinkT = Math.max(0, a.blinkT - dt);
  p.eyes.scale.y = a.blinkT > 0 ? .12 : 1;
  if (a.talk > 0) {
    a.talk -= dt;
    const o = Math.abs(Math.sin(time * 13 + a.t)) * .7 + Math.abs(Math.sin(time * 7.3)) * .5;
    p.mouth.scale.set(.9 + o * .1, 1 + o * 1.7, 1);
  } else p.mouth.scale.set(1, 1, 1);
}

const BLOCK = {
  diner: {
    you: { x: -1.02, z: -.8, yaw: Math.PI / 2, pose: 'sit', base: 'table' },
    npc: { from: [2.5, 1.9], path: [[1.05, .55], [1.02, -.8]], x: 1.02, z: -.8, yaw: -Math.PI / 2, pose: 'sit', base: 'table' },
    extras: [
      { look: 1, x: 4.8, z: -.2, yaw: Math.PI / 2, pose: 'sit', act: 'eat', base: 'table' }, { look: 4, x: 4.8, z: 2.2, yaw: Math.PI / 2, pose: 'sit', act: 'read' },
      { look: 2, x: -1.02, z: -3.9, yaw: Math.PI / 2, pose: 'sit', act: 'talk', base: 'table' }, { look: 7, x: 1.02, z: -3.9, yaw: -Math.PI / 2, pose: 'sit', act: 'eat', base: 'table' },
      { look: 3, x: 6.05, z: 3.3, yaw: -Math.PI / 2, loop: [[6.05, 3.3], [6.05, -1.4]] },
    ],
  },
  office: {
    you: { x: -1, z: -1.15, yaw: 2.4 },
    npc: { from: [2.7, -5.1], fromYaw: Math.PI, delay: .55, path: [[2.1, -3.0], [1.05, -2.15]], x: 1.05, z: -2.15, yaw: -1.2 },
    third: { x: -2.3, z: -3.05, yaw: .85, base: 'fold' },
    extras: [{ look: 5, x: -4.35, z: 2.2, yaw: -Math.PI / 2, pose: 'sit', act: 'type' }, { look: 8, x: 4.55, z: 2.5, yaw: Math.PI / 2, pose: 'sit', act: 'type' }, { look: 4, x: 3.2, z: 4.6, yaw: 0, loop: [[3.2, 4.6], [-2.8, 4.8]] }],
  },
  board: {
    you: { x: -3.75, z: -3.1, yaw: -2.4 },
    npc: { x: -5.1, z: -4.65, yaw: .75, base: 'hips' },
    third: { x: -2.75, z: -4.65, yaw: -.8, base: 'fold' },
    extras: [{ look: 5, x: -4.35, z: 2.2, yaw: -Math.PI / 2, pose: 'sit', act: 'type' }, { look: 8, x: 4.55, z: 2.5, yaw: Math.PI / 2, pose: 'sit', act: 'type' }],
  },
  marsh: {
    you: { x: -.85, z: -1.05, yaw: 1.9 },
    npc: { x: 1.1, z: -1.5, yaw: -1.5, pose: 'sit', base: 'fold' },
    third: { x: 2.6, z: -2.8, yaw: -.8, base: 'hip' },
    extras: [{ look: 5, x: -4.35, z: 2.2, yaw: -Math.PI / 2, pose: 'sit', act: 'type' }],
  },
  hall: {
    you: { x: -.42, z: -1.55, yaw: Math.PI },
    npc: { x: 0, z: -4.42, yaw: 0, pose: 'sit', base: 'table', face: false },
    extras: [{ look: 7, x: 4.3, z: -3.5, yaw: -1.2, base: 'fold' }, { look: 1, x: -4.35, z: 2.3, yaw: -Math.PI / 2, pose: 'sit', act: 'type' }],
  },
  arcade: {
    you: { x: -1.25, z: -1.65, yaw: 2.6 },
    npc: { from: [0, -4.15], fromYaw: Math.PI, delay: 1.1, path: [[.1, -3.45], [.42, -2.9]], x: .42, z: -2.9, yaw: -2.2, base: 'fold' },
    startAct: 'play',
    extras: [{ look: 3, x: -3.6, z: -4.15, yaw: Math.PI, act: 'play', face: false }, { look: 1, x: 3.6, z: -4.15, yaw: Math.PI, act: 'play', face: false }, { look: 5, x: 5.4, z: -4.15, yaw: Math.PI, act: 'play', face: false }, { look: 8, x: -5.4, z: -4.15, yaw: Math.PI, act: 'play', face: false }, { look: 9, x: 2.7, z: -3.6, yaw: 3, base: 'hips' }, { look: 0, x: -4.4, z: 3.2, yaw: 0, loop: [[-4.4, 3.2], [3.8, 2.4]] }],
  },
};
Object.assign(BLOCK, {
  bank: {
    you: { x: -1.05, z: 1.05, yaw: 2.2 }, npc: { from: [2.1, -1.5], path: [[1.1, .3]], x: 1.1, z: .3, yaw: -1.9, base: 'hips' }, third: { x: -2.55, z: -.5, yaw: 1.0, base: 'fold' },
    extras: [{ look: 1, x: -4.4, z: -4.85, yaw: 0, act: 'type' }, { look: 5, x: -.8, z: -4.85, yaw: 0, act: 'type' }, { look: 4, x: 4.3, z: -2.9, yaw: 2.6, base: 'fold' }, { look: 7, x: 5.6, z: 2.4, yaw: -2, base: 'hip' }],
  },
  meridian: {
    you: { x: -.85, z: 1.05, yaw: 2.2 }, npc: { x: 1, z: .15, yaw: -1.9, base: 'fold' }, third: { x: -1.9, z: -.1, yaw: 1.2, base: 'hip' },
    extras: [{ look: 4, x: 3.5, z: -2.95, yaw: Math.PI, pose: 'sit', act: 'type' }, { look: 5, x: 3.5, z: 3.1, yaw: Math.PI, pose: 'sit', act: 'type' }, { look: 7, x: -5.6, z: -4.3, yaw: Math.PI, act: 'read' }],
  },
  home: {
    you: { x: -.85, z: 1.9, yaw: 2.3 }, npc: { x: 1.2, z: .25, yaw: -Math.PI / 2, pose: 'sit', base: 'down' }, third: { x: -2.2, z: .9, yaw: 1.3, base: 'fold' }, extras: [],
  },
  motel: { you: { x: -.6, z: 2, yaw: 2.4 }, npc: { x: 1.2, z: 1.2, yaw: -1.9 }, extras: [] },
  gun: {
    you: { x: -.4, z: -1.75, yaw: Math.PI }, npc: { x: 0, z: -4.5, yaw: 0, base: 'hips', face: false }, third: { x: 1.5, z: -1.7, yaw: -2.5, base: 'fold' },
    extras: [{ look: 2, x: -5.5, z: 1, yaw: 1.5, act: 'read' }],
  },
});
BLOCK.diner.third = { x: -.15, z: 1.15, yaw: Math.PI, base: 'fold' };
BLOCK.hall.third = { x: -1.75, z: -1.3, yaw: 2.8, base: 'fold' };
BLOCK.arcade.third = { x: -2.55, z: -2.05, yaw: 1.4, base: 'fold' };
BLOCK.dinerSeat = { ...BLOCK.diner, npc: { x: 1.02, z: -.8, yaw: -Math.PI / 2, pose: 'sit', base: 'table' } };
const EXTRA_LOOKS = [
  { coat: '#3f6f9e', pants: '#2d3f5e', hairStyle: 'short' }, { coat: '#d9558a', tie: '#f6e7a8', shirt: '#f6e7a8', female: true, hairStyle: 'bob', hair: '#b5763a' },
  { coat: '#b98d55', tie: '#7a3c28', hairStyle: 'bald', skin: '#f0c8a4' }, { coat: '#b9402f', shirt: '#f0e8d8', tie: '#f0e8d8', female: true, hairStyle: 'pony', skin: '#b97c54' },
  { coat: '#59606b', tie: '#7d2820', skin: '#d9a57c', hairStyle: 'short', hair: '#8d8a84' }, { coat: '#6d7a8c', tie: '#27425f', female: true, hairStyle: 'bob', hair: '#1d1612', skin: '#8a5636' },
  { coat: '#2f9c94', shirt: '#fff', tie: '#fff', hairStyle: 'afro', skin: '#5e3a26' }, { coat: '#7c3f52', tie: '#3d2030', hairStyle: 'short', hair: '#46301f' },
  { coat: '#8e6bb8', shirt: '#f3ecd8', tie: '#f3ecd8', female: true, hairStyle: 'pony', hair: '#c79a54' }, { coat: '#e6c23c', shirt: '#2f2a26', tie: '#2f2a26', hairStyle: 'afro', hair: '#46301f', height: .93 },
];

export function getSet(kind) { return sets[kind] || (sets[kind] = makeSet(kind)); }
export { mkActor, poseActor, BLOCK, EXTRA_LOOKS };
let A = null;
const cam = { p: new THREE.Vector3(), l: new THREE.Vector3(), drift: new THREE.Vector3(), lastShot: '', lastWho: '', n: 0 };
const H = new THREE.Vector3(), O = new THREE.Vector3();
const headOf = (a, v) => v.set(a.x, (a.pose === 'sit' ? 1.3 : 1.72) * a.h.scale.y, a.z);

export const Stage = {
  /**
   * kind: set name. cast: { displayName: look }. opts.block picks staging, opts.third adds a partner.
   */
  open(kind, cast, opts = {}) {
    const s = getSet(kind);
    const blockKey = opts.block || kind, B0 = BLOCK[blockKey] || BLOCK.office;
    // In-place staging: actors start exactly where they stood in the room
    const B = opts.at ? { ...B0, ...opts.at, extras: opts.inRoom ? [] : B0.extras, startAct: null } : B0;
    const names = Object.keys(cast);
    const you = mkActor(charLook(G.char), B.you, '__you'), npc = mkActor(cast[names[0]], B.npc, names[0]);
    if (B.startAct) { npc.act = B.startAct; }
    const list = [you, npc];
    if (opts.third && B.third) { const [nm, look] = opts.third; list.push(mkActor(look, B.third, nm)); }
    const extras = (B.extras || []).map(c => mkActor(EXTRA_LOOKS[c.look] || EXTRA_LOOKS[0], c, ''));
    [...list, ...extras].forEach(a => s.add(a.h));
    extras.filter(e => e.act === 'talk').forEach(e => { e.look = extras.find(o => o !== e && Math.abs(o.z - e.z) < .1) || null; });
    you.look = npc; npc.look = you; if (list[2]) list[2].look = npc;
    A = { s, you, npc, list, extras, all: [...list, ...extras], t: 0, block: blockKey, extraTick: opts.extraTick, occ: opts.occluders || [] };
    G.view = { scene: s, camera }; G.tick = Stage.update; G.lockable = false;
    camera.near = .05; camera.far = 40;
    cine(true);
    Object.assign(cam, { lastShot: '', lastWho: '', n: 0 });
    Stage.shot('wide', npc, you, true);
    setSayHook((who, text, o) => { if (A) Stage.line(who, text, o || {}); });
  },
  // Let the opening blocking play before the first line
  intro() {
    if (!A) return Promise.resolve();
    const wait = A.npc.path.length ? Math.min(3.4, A.npc.delay + 2.4) : .5;
    if (A.npc.act === 'play') setTimeout(() => { if (A) A.npc.act = null; }, A.npc.delay * 1000);
    return new Promise(r => setTimeout(r, wait * 1000));
  },
  actor(name) { return !A ? null : A.list.find(a => a.name === name) || A.you; },
  gest(a, name, dur = 1.8) { a.gesture = name; a.gT = 0; a.gDur = dur; },
  line(who, text, o) {
    const sp = A.list.find(a => a.name === who) || A.you;
    const other = sp === A.you ? (A.lastNpc || A.npc) : A.you;
    if (sp !== A.you) A.lastNpc = sp;
    if (o.pose && sp.pose !== 'walk') { sp.pose = o.pose; if (o.pose === 'stand') { sp.base = 'rest'; sp.face = true; } }
    if (o.base) sp.base = o.base;
    for (const a of A.list) if (a !== sp) a.look = sp;
    sp.look = other;
    sp.talk = Math.min(5.5, text.length * .052 + .25);
    // Choose a gesture from the line's tone, unless the script names one
    let g = o.g;
    if (!g) {
      if (/[！!]/.test(text)) g = Math.random() < .55 ? 'point' : 'both';
      else if (/[？?]/.test(text)) g = ['open', 'shrug', 'chin'][Math.floor(Math.random() * 3)];
      else if (/[…]/.test(text)) g = ['away', 'down', 'chin'][Math.floor(Math.random() * 3)];
      else g = Math.random() < .28 ? null : CHATTER[(cam.n + text.length) % CHATTER.length];
    }
    if (g && sp.pose === 'sit' && ['hips', 'hip'].includes(g)) g = 'open';
    if (g && g !== 'none') Stage.gest(sp, g, Math.max(1.5, sp.talk));
    if (o.nod) sp.nod = .85; if (o.shake) sp.shake = .85;
    // Listeners react a beat later
    for (const a of A.list) if (a !== sp) {
      const roll = Math.random();
      setTimeout(() => {
        if (!A || !A.list.includes(a)) return;
        if (o.react === 'shake') a.shake = .8;
        else if (roll < .42) a.nod = .7;
        else if (roll < .62 && a.pose !== 'walk') Stage.gest(a, a.pose === 'sit' ? 'chin' : ['fold', 'hip', 'chin'][Math.floor(Math.random() * 3)], 2.6);
      }, 500 + Math.random() * 900);
    }
    // Coverage: never the same framing twice in a row
    let type = o.shot;
    if (!type) {
      const emphatic = /[！!…]/.test(text), opts2 = emphatic ? ['close', 'ots', 'low'] : ['ots', 'ots', 'close', 'wide', 'side', 'low'];
      const pool = opts2.filter(q => q !== cam.lastShot);
      type = pool[(cam.n * 7 + text.length) % pool.length];
    }
    Stage.shot(type, sp, other);
  },
  shot(type, a, b) {
    cam.lastShot = type; cam.lastWho = a.name; cam.n++;
    headOf(a, H); headOf(b, O);
    const d = new THREE.Vector3().subVectors(H, O).setY(0).normalize();
    const base = new THREE.Vector3(-d.z, 0, d.x);
    if (base.z < 0) base.negate();
    const frame = (t, sg) => {
      const side = base.clone().multiplyScalar(sg), mid = new THREE.Vector3().addVectors(H, O).multiplyScalar(.5);
      const p = new THREE.Vector3(), l = new THREE.Vector3(); let fov = 38;
      if (t === 'close') { p.copy(H).addScaledVector(d, -1.25).addScaledVector(side, .42); p.y = H.y + .03; l.copy(H); l.y -= .05; fov = 30; }
      else if (t === 'wide') { p.copy(mid).addScaledVector(side, 3.4); p.y = 1.55; l.copy(mid); l.y = Math.min(H.y, O.y) - .22; fov = 46; }
      else if (t === 'side') { p.copy(H).addScaledVector(side, 1.75).addScaledVector(d, -.45); p.y = H.y + .02; l.copy(H).addScaledVector(d, -.28); l.y -= .1; fov = 34; }
      else if (t === 'low') { p.copy(O).addScaledVector(d, .12).addScaledVector(side, .62); p.y = H.y - .46; l.copy(H); l.y -= .04; fov = 36; }
      else { p.copy(O).addScaledVector(d, -.72).addScaledVector(side, .46); p.y = O.y + .1; l.copy(H); l.y -= .1; fov = 38; }
      p.x = clamp(p.x, -7.1, 7.1); p.z = clamp(p.z, -5.6, 5.6); p.y = clamp(p.y, .45, 3);
      return { p, l, fov, side };
    };
    // Reject any framing where another person stands between the lens and the speaker
    const clear = (r, allow) => {
      const seg = new THREE.Vector3().subVectors(r.l, r.p), len = seg.length(); seg.normalize();
      for (const q of [...A.list, ...A.occ]) {
        if (q === a || q === allow || !q.h.visible) continue;
        for (const y of [1.0, 1.45]) {
          const v = new THREE.Vector3(q.h.position.x - r.p.x, y - r.p.y, q.h.position.z - r.p.z), t = v.dot(seg);
          if (t < .15 || t > len - .25) continue;
          if (v.addScaledVector(seg, -t).length() < .36) return false;
        }
      }
      return true;
    };
    const tries = [[type, 1], [type, -1], ['close', 1], ['close', -1], ['side', 1], ['side', -1], ['wide', 1], ['wide', -1]];
    let pick = null;
    for (const [t, sg] of tries) { const r = frame(t, sg); if (clear(r, t === 'ots' || t === 'low' ? b : null)) { pick = r; break; } }
    pick = pick || frame('close', 1);
    cam.p.copy(pick.p); cam.l.copy(pick.l);
    cam.drift.subVectors(pick.l, pick.p).setY(0).normalize().multiplyScalar(type === 'wide' ? .035 : .024);
    if (cam.n % 2) cam.drift.addScaledVector(pick.side, .012);
    camera.fov = pick.fov; camera.updateProjectionMatrix();
    camera.position.copy(pick.p); camera.lookAt(pick.l);
  },
  update(dt) {
    if (!A) return;
    A.t += dt;
    for (const a of A.all) poseActor(a, dt, A.t);
    A.extraTick?.(dt);
    cam.p.addScaledVector(cam.drift, dt);
    camera.position.copy(cam.p);
    camera.position.y += Math.sin(A.t * .55) * .005;
    camera.position.x += Math.sin(A.t * .4) * .004;
    camera.lookAt(cam.l);
  },
  close() {
    if (!A) return;
    A.all.forEach(a => A.s.remove(a.h));
    A = null; setSayHook(null); cine(false);
  },
  debug: () => A,
};

// Slowly-turning preview for the creator
let preview = null;
export const Studio = {
  open() {
    const s = sets.studio || (sets.studio = makeSet('studio'));
    preview = { s, h: null, a: .35, spin: .45, view: 'full', cam: new THREE.Vector3(), look: new THREE.Vector3() };
    G.view = { scene: s, camera }; G.lockable = false;
    G.tick = dt => {
      const faceView = preview.view === 'face';
      preview.a += dt * preview.spin; preview.spin += ((faceView ? 0 : .45) - preview.spin) * Math.min(1, dt * 1.5);
      // On the face tab, settle so the face looks at the camera
      if (faceView && Math.abs(preview.spin) < .3) { const tgt = Math.round(preview.a / (Math.PI * 2)) * Math.PI * 2 + .25; preview.a += (tgt - preview.a) * Math.min(1, dt * 3); }
      if (preview.h) { preview.h.rotation.y = preview.a; legsGait(preview.h, 0, 0); gait(preview.h, 0, 0, 0); }
      const narrow = innerWidth < 760, face = preview.view === 'face';
      const want = face ? [narrow ? 0 : .38, 1.66, 2.1] : [narrow ? 0 : 1.2, 1.5, 5.6], lk = face ? [narrow ? 0 : .38, 1.6, 0] : [narrow ? 0 : 1.2, 1.02, 0];
      const k = 1 - Math.exp(-6 * dt);
      preview.cam.x += (want[0] - preview.cam.x) * k; preview.cam.y += (want[1] - preview.cam.y) * k; preview.cam.z += (want[2] - preview.cam.z) * k;
      preview.look.x += (lk[0] - preview.look.x) * k; preview.look.y += (lk[1] - preview.look.y) * k; preview.look.z += (lk[2] - preview.look.z) * k;
      camera.position.copy(preview.cam); camera.lookAt(preview.look);
    };
    camera.fov = 30; camera.near = .1; camera.far = 40; camera.updateProjectionMatrix();
    const narrow = innerWidth < 760;
    camera.position.set(narrow ? 0 : 1.2, 1.5, 5.6); camera.lookAt(narrow ? 0 : 1.2, 1.02, 0);
    preview.cam.copy(camera.position); preview.look.set(narrow ? 0 : 1.2, 1.02, 0);
  },
  view(v) { if (preview) preview.view = v; },
  turn(d) { if (preview) preview.spin = d * 6; },
  set(look) {
    if (preview.h) preview.s.remove(preview.h);
    preview.h = makeHuman(look); preview.h.rotation.y = preview.a; preview.s.add(preview.h);
  },
  close() { if (preview && preview.h) preview.s.remove(preview.h); preview = null; G.tick = null; },
};
