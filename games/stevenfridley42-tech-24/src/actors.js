import { THREE, Batch, clamp, lerp, flatMat, actorMat, carMat } from './core.js';

export const SKINS = ['#f0c8a4', '#d9a57c', '#b97c54', '#8a5636', '#5e3a26'];
export const HAIRC = ['#1d1612', '#46301f', '#8a5a2c', '#c79a54', '#8d8a84'];
export const COATS = ['#c9a860', '#59606b', '#6a4a32', '#2f3d52', '#7d7a5c', '#8c3f30'];
export const TIES = ['#c8682a', '#7d2820', '#27425f', '#3f5f43', '#1d1a17'];
export const HAIRS = [['short', '短髪'], ['slick', 'オールバック'], ['mullet', 'マレット'], ['perm', 'パーマ'], ['afro', 'アフロ'], ['bob', 'ボブ'], ['long', 'ロング'], ['pony', 'ポニー'], ['bald', 'サイド刈り']];
export const HAIRC_ALL = ['#1d1612', '#46301f', '#8a5a2c', '#c79a54', '#e3c98a', '#9c3b1f', '#8d8a84', '#d8d4cc'];
export const OUTFITS = [['suit', 'スーツ'], ['trench', 'トレンチコート'], ['leather', '革ジャン'], ['wind', 'ウィンドブレーカー'], ['vest', 'ベスト姿']];
export const GLASSES = [['none', 'なし'], ['aviator', 'アビエーター'], ['round', '丸メガネ'], ['shades', 'サングラス']];
export const BEARDS = [['none', 'なし'], ['mustache', '口ひげ'], ['stubble', '無精ひげ'], ['beard', 'あごひげ']];
export const SHIRTS = ['#e8e2d2', '#c4d2d7', '#dcc8a0', '#f0d9d9', '#2f2a26', '#6f9c94'];
export const PANTS = ['#39352f', '#2d3f5e', '#5a4330', '#6b6452', '#22242b', '#8c7a5a'];
export const BUILDS = [['slim', '細身'], ['mid', '標準'], ['broad', 'がっしり']];

const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
function bumpy(r, amp, seed = 3) {
  const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + amp * Math.sin(x * 31 + seed) * Math.cos(y * 27 + z * 23);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  return g;
}

// Skeleton proportions (metres)
const HIP = .92, LEG_Y = .88, THIGH = .42, SHIN = .40, UARM = .33, FARM = .31;

function seg(len, top, bot, color, extra) {
  const b = new Batch();
  b.geo(new THREE.CylinderGeometry(top, bot, len, 6), color, 0, -len / 2, 0);
  if (extra) extra(b);
  return b.build();
}

const cache = new Map();
const mixC = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
function buildHuman(o) {
  const { skin, hair, hairStyle, coat, shirt, tie, pants, female, rosette, tactical } = o;
  const outfit = o.outfit || 'suit', glasses = o.glasses || 'none', beard = o.beard || 'none';
  const g = new THREE.Group();
  const body = new Batch(), hd = new Batch();
  const w = (female ? .9 : 1) * (o.build === 'slim' ? .9 : o.build === 'broad' ? 1.12 : 1);
  const open = outfit === 'leather' || outfit === 'wind';
  body.geo(new THREE.CylinderGeometry(.205 * w, .25 * w, .34, 7), pants, 0, .98, 0, 1, 1, .72);
  const top = outfit === 'vest' ? shirt : coat;
  body.geo(new THREE.CylinderGeometry(.285 * w, .225 * w, .58, 7), top, 0, 1.25, 0, 1, 1, .68);
  if (!tactical) {
    if (outfit === 'trench') {
      // Knee-length coat with a belt
      body.geo(new THREE.CylinderGeometry(.245 * w, .32 * w, .62, 8), coat, 0, .74, -.005, 1, 1, .74);
      body.box(0, 1.02, 0, .52 * w, .06, .38 * w, mixC(coat, '#1d1712', .45));
      body.box(0, 1.02, .19 * w, .07, .07, .03, '#c9a84d');
    } else if (outfit === 'suit' || outfit === 'vest') body.geo(new THREE.CylinderGeometry(.235 * w, .285 * w, .3, 7), outfit === 'vest' ? pants : coat, 0, .95, -.005, 1, 1, .72);
    else body.box(0, 1.0, 0, .5 * w, .08, .36 * w, outfit === 'wind' ? '#efe6d2' : mixC(coat, '#1d1712', .3));
    body.box(0, 1.34, .172 * w, .17, .34, .035, shirt);
    if (!open) { body.box(0, 1.27, .197 * w, .065, .34, .025, tie); body.box(0, 1.47, .185 * w, .09, .07, .03, tie); }
    body.geo(new THREE.ConeGeometry(.09, .22, 3), open ? coat : shirt, -.095, 1.45, .17 * w, 1, 1, .25, 0, 0, -.5);
    body.geo(new THREE.ConeGeometry(.09, .22, 3), open ? coat : shirt, .095, 1.45, .17 * w, 1, 1, .25, 0, 0, .5);
    if (outfit === 'vest') { body.box(-.13 * w, 1.22, .18 * w, .13, .36, .035, pants); body.box(.13 * w, 1.22, .18 * w, .13, .36, .035, pants); }
    else { body.box(-.15 * w, 1.28, .178 * w, .1, .44, .035, coat); body.box(.15 * w, 1.28, .178 * w, .1, .44, .035, coat); }
    if (outfit === 'wind') { body.box(0, 1.3, .2 * w, .5 * w, .07, .02, '#e0b24a'); body.box(0, 1.22, .2 * w, .5 * w, .05, .02, '#2f9c94'); }
    if (outfit === 'leather') body.box(.03, 1.25, .2 * w, .012, .46, .012, '#a9a79d');
    // Gold FBI badge clipped on the belt
    if (o.badge) body.box(.12 * w, .99, .21 * w, .06, .07, .015, '#d8b04a');
  } else {
    body.box(0, 1.27, .03, .46, .5, .39, '#20242a');
    body.box(-.12, 1.15, .22, .13, .16, .06, '#30343a');
    body.box(.12, 1.15, .22, .13, .16, .06, '#30343a');
    body.box(0, .98, 0, .49, .07, .36, '#111317');
  }
  if (rosette) {
    body.geo(new THREE.CylinderGeometry(.075, .075, .025, 9), '#c8342c', -.17, 1.39, .205, 1, 1, 1, Math.PI / 2);
    body.geo(new THREE.CylinderGeometry(.04, .04, .03, 8), '#efe6d2', -.17, 1.39, .22, 1, 1, 1, Math.PI / 2);
    body.box(-.19, 1.27, .205, .05, .18, .012, '#c8342c');
    body.box(-.145, 1.27, .205, .05, .18, .012, '#2c4f86');
  }
  // Rounded shoulders so the jacket doesn't look like a tube
  { const sh = tactical ? '#2b3036' : outfit === 'vest' ? shirt : coat; for (const s of [-1, 1]) body.geo(ico(.105 * w, 1), sh, s * .262 * w, 1.47, 0, 1, .72, .95); }
  body.geo(new THREE.CylinderGeometry(.068, .08, .1, 6), skin, 0, 1.53, 0);
  // Head (separate so it can look around)
  hd.geo(new THREE.CylinderGeometry(.066, .07, .08, 6), skin, 0, 1.59, 0);
  hd.geo(ico(.145, 1), skin, 0, 1.71, .01, .92, 1.16, 1);
  hd.geo(new THREE.ConeGeometry(.027, .06, 4), skin, 0, 1.70, .15, 1, 1, 1, 1.4);
  for (const s of [-1, 1]) {
    hd.box(s * .055, 1.767, .13, .056, .012, .012, hairStyle === 'bald' ? '#3a312b' : hair);
    hd.geo(ico(.03, 0), skin, s * .137, 1.71, 0, .55, 1, .8);
  }
  if (hairStyle === 'afro') hd.geo(bumpy(.21, .08), hair, 0, 1.885, -.075, 1, .88, 1);
  else if (hairStyle === 'perm') hd.geo(bumpy(.18, .13, 7), hair, 0, 1.835, -.04, 1, .82, 1);
  else if (hairStyle === 'bob') {
    hd.geo(bumpy(.17, .05), hair, 0, 1.79, -.025, 1, .83, 1);
    hd.geo(new THREE.CylinderGeometry(.16, .19, .25, 7), hair, 0, 1.64, -.065, 1, 1, .78);
  } else if (hairStyle === 'long') {
    hd.geo(bumpy(.17, .05), hair, 0, 1.79, -.025, 1, .83, 1);
    hd.geo(new THREE.CylinderGeometry(.165, .2, .46, 7), hair, 0, 1.55, -.08, 1, 1, .7);
  } else if (hairStyle === 'mullet') {
    hd.geo(bumpy(.157, .04), hair, 0, 1.81, -.025, 1, .66, 1);
    hd.geo(new THREE.CylinderGeometry(.12, .15, .3, 7), hair, 0, 1.6, -.11, 1, 1, .6);
  } else if (hairStyle === 'slick') {
    hd.geo(ico(.153, 1), hair, 0, 1.8, -.04, 1, .62, 1.08);
    hd.box(0, 1.82, .09, .2, .05, .06, hair);
  } else if (hairStyle === 'pony') {
    hd.geo(bumpy(.162, .04), hair, 0, 1.79, -.025, 1, .78, 1);
    hd.geo(new THREE.ConeGeometry(.07, .36, 5), hair, 0, 1.62, -.19, 1, 1, 1, Math.PI);
  } else if (hairStyle === 'bald') {
    for (const s of [-1, 1]) hd.geo(bumpy(.075, .08), hair, s * .125, 1.75, -.045, .6, 1, 1.2);
  } else hd.geo(bumpy(.157, .035), hair, 0, 1.805, -.025, 1, .68, 1);
  // Facial hair
  const fh = beard === 'stubble' ? mixC(skin, hair, .45) : hair;
  if (beard === 'mustache' || beard === 'beard') hd.box(0, 1.648, .136, .1, .024, .02, hair);
  if (beard === 'beard' || beard === 'stubble') {
    hd.box(0, 1.588, .112, .12, .055, .055, fh);
    for (const s of [-1, 1]) hd.box(s * .108, 1.64, .06, .04, .12, .11, fh);
  }
  // Glasses: 1980s aviators, round frames or dark shades
  if (glasses !== 'none') {
    const frame = glasses === 'aviator' ? '#c9a84d' : glasses === 'round' ? '#2b2520' : '#17140f';
    const lens = glasses === 'shades' ? '#101010' : glasses === 'aviator' ? '#5f4a2a' : '#9fb8bf';
    for (const s of [-1, 1]) {
      hd.box(s * .056, 1.73, .148, glasses === 'round' ? .05 : .062, glasses === 'aviator' ? .056 : .046, .008, lens);
      hd.box(s * .056, 1.758, .15, .064, .008, .01, frame);
      hd.box(s * .132, 1.738, .07, .008, .012, .15, frame);
    }
    hd.box(0, 1.748, .15, .04, .008, .01, frame);
  }

  const spine = new THREE.Group(); spine.name = 'body'; spine.position.y = HIP; g.add(spine);
  const torso = body.build(); torso.geometry.translate(0, -HIP, 0); spine.add(torso);
  const head = hd.build(); head.geometry.translate(0, -1.56, 0); head.name = 'head'; head.position.y = 1.56 - HIP; spine.add(head);
  // Eyes and mouth are separate so they can blink and speak
  const eb = new Batch(); for (const s of [-1, 1]) { eb.box(s * .055, 0, 0, .036, .023, .012, '#1b1512'); eb.box(s * .049, .004, .004, .009, .009, .006, '#f4efe4'); }
  const eyes = eb.build({ cast: false }); eyes.name = 'eyes'; eyes.position.set(0, 1.735 - 1.56, .128); head.add(eyes);
  const mb = new Batch(); mb.box(0, 0, 0, .062, .011, .012, '#5a2a24');
  const mouth = mb.build({ cast: false }); mouth.name = 'mouth'; mouth.position.set(0, 1.625 - 1.56, .127); head.add(mouth);

  const armColor = tactical ? '#2b3036' : outfit === 'vest' ? shirt : coat, legColor = tactical ? '#2b3036' : pants;
  for (const [s, x] of [['L', .315 * w], ['R', -.315 * w]]) {
    const a = seg(UARM, .078, .064, armColor); a.name = 'arm' + s; a.position.set(x, 1.47 - HIP, 0); spine.add(a);
    const f = seg(FARM, .064, .052, armColor, b => b.geo(ico(.058, 0), skin, 0, -FARM - .05, .015, 1, 1.15, 1.25));
    f.name = 'fore' + s; f.position.y = -UARM; a.add(f);
  }
  for (const [s, x] of [['L', .115], ['R', -.115]]) {
    const l = seg(THIGH, .108, .08, legColor); l.name = 'leg' + s; l.position.set(x, LEG_Y, 0); g.add(l);
    const n = seg(SHIN, .08, .058, legColor); n.name = 'shin' + s; n.position.y = -THIGH; l.add(n);
    const fb = new Batch(); fb.box(0, -.04, .065, .125, .08, .28, o.shoes || '#1d1712');
    const ft = fb.build(); ft.name = 'foot' + s; ft.position.y = -SHIN; n.add(ft);
  }
  return g;
}

export function makeHuman(o) {
  const opt = { skin: SKINS[1], hair: HAIRC[1], hairStyle: 'short', coat: COATS[0], shirt: '#e8e2d2', tie: TIES[0], pants: '#39352f', ...o };
  const k = JSON.stringify(opt);
  if (!cache.has(k)) cache.set(k, buildHuman(opt));
  const h = cache.get(k).clone(true);
  h.scale.setScalar(opt.height || 1);
  h.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; if (c.material === flatMat) c.material = actorMat; } });
  h.add(blob(.95, .95));
  const parts = {};
  for (const n of ['armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR', 'footL', 'footR', 'head', 'body', 'eyes', 'mouth']) parts[n] = h.getObjectByName(n);
  h.userData.parts = parts;
  h.userData.seed = Math.random() * 10;
  return h;
}

const legExtent = (a, b) => THIGH * Math.cos(a) + SHIN * Math.cos(a + b);

// Procedural legs: pelvis height is solved so the lower foot stays on the ground.
// Each leg runs a heel-strike, flat-foot, toe-off and swing cycle.
const wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a));
function poseLegs(p, phase, move, run) {
  const A = lerp(.42, .86, run) * move, K = lerp(1.0, 1.9, run) * move;
  const leg = (ph, thigh, shin, foot) => {
    const w = wrapPi(ph), s = Math.sin(ph);
    const a = -A * s - .16 * run * move;
    let b, f;
    if (Math.cos(ph) > 0) {               // swing: leg travels back to front
      const u = (w + Math.PI / 2) / Math.PI;
      b = .05 + K * Math.sin(Math.PI * Math.pow(u, .72)) * .95;
      f = -(a + b) - .16 * move * u;        // toes lift to clear the ground
    } else {                               // stance: weight on this foot
      const v = (wrapPi(w - Math.PI / 2) + Math.PI) / Math.PI;
      b = .04 + .16 * move * Math.sin(Math.PI * Math.min(1, v * 1.7)) * (1 - run * .4);
      f = -(a + b) + .62 * move * Math.pow(Math.max(0, (v - .62) / .38), 1.6) - .18 * move * Math.max(0, 1 - v * 6);
    }
    thigh.rotation.x = a; shin.rotation.x = b; foot.rotation.x = f;
    return legExtent(a, b);
  };
  const hL = leg(phase, p.legL, p.shinL, p.footL), hR = leg(phase + Math.PI, p.legR, p.shinR, p.footR);
  return (THIGH + SHIN) - Math.max(hL, hR);
}

/**
 * Full-body locomotion pose.
 * move 0..1 idle→moving, run 0..1 walk→sprint, opt: lean, side, look, air
 */
export function gait(h, phase, move, run, opt = {}) {
  const p = h.userData.parts, t = performance.now() * .001 + h.userData.seed;
  let drop = poseLegs(p, phase, move, run);
  if (opt.air) {
    const q = clamp(opt.air, 0, 1);
    p.legL.rotation.x = lerp(p.legL.rotation.x, -.8, q); p.shinL.rotation.x = lerp(p.shinL.rotation.x, 1.15, q);
    p.legR.rotation.x = lerp(p.legR.rotation.x, .25, q); p.shinR.rotation.x = lerp(p.shinR.rotation.x, .65, q);
    drop *= 1 - q;
  }
  drop += opt.crouch || 0;
  // Weight shifts over the standing foot; the pelvis tilts and the shoulders answer
  const c = Math.cos(phase), s = Math.sin(phase);
  const sway = -c * .03 * move * (1 - run * .7) + Math.sin(t * .8) * .012 * (1 - move);
  const breath = Math.sin(t * 1.7) * .006 * (1 - move);
  p.legL.position.y = p.legR.position.y = LEG_Y - drop;
  p.legL.position.x = .115 + sway; p.legR.position.x = -.115 + sway;
  const flight = run * move * .07 * Math.max(0, Math.sin(phase * 2 + .6));
  p.body.position.set(sway, HIP - drop + breath + flight, 0);
  p.legL.position.y += flight; p.legR.position.y += flight;

  const aSw = lerp(.3, 1.05, run) * move, lag = phase - .35;
  const idleSway = Math.sin(t * .9) * .025 * (1 - move);
  p.armL.rotation.set(aSw * Math.sin(lag) + idleSway - .1 * run * move, 0, .09 + .06 * run - sway * .6);
  p.armR.rotation.set(-aSw * Math.sin(lag) - idleSway - .1 * run * move, 0, -.09 - .06 * run - sway * .6);
  const el = lerp(.18, 1.55, run * move) + .08 * move;
  p.foreL.rotation.x = -el - Math.max(0, -Math.sin(lag)) * .3 * move;
  p.foreR.rotation.x = -el - Math.max(0, Math.sin(lag)) * .3 * move;

  p.body.rotation.x = lerp(.02, .19, run) * move + (opt.lean || 0) + (opt.crouch || 0) * .5;
  p.body.rotation.z = (opt.side || 0) + c * .035 * move * (1 - run * .4);
  const twist = -s * lerp(.09, .2, run) * move;
  if (!opt.keepTwist) p.body.rotation.y = twist;
  // The head stays level and steady while the body moves under it
  p.head.rotation.y = (opt.look || 0) - twist * .85 + Math.sin(t * .37) * .05 * (1 - move);
  p.head.rotation.x = -p.body.rotation.x * .8 + Math.sin(t * .53) * .018 * (1 - move);
  p.head.rotation.z = -p.body.rotation.z * .7;
}

export function animHuman(h, phase, amt) {
  const mv = amt > .03 ? clamp(amt / .55, 0, 1) : 0, run = clamp((amt - .62) / .38, 0, 1);
  gait(h, phase, mv, run, { keepTwist: amt <= .03 });
}
// Legs only, for characters whose arms are aiming
export function legsGait(h, phase, move, run = .35) {
  const p = h.userData.parts, drop = poseLegs(p, phase, move, run);
  p.legL.position.y = p.legR.position.y = LEG_Y - drop;
  p.body.position.y = HIP - drop;
}
export function aimPose(h) {
  const p = h.userData.parts;
  p.armR.rotation.set(-1.42, 0, .1); p.foreR.rotation.x = -.08;
  p.armL.rotation.set(-1.08, 0, -.52); p.foreL.rotation.x = -.62;
}
export function handsUp(h) {
  const p = h.userData.parts;
  p.armR.rotation.set(0, 0, -2.55); p.armL.rotation.set(0, 0, 2.55);
  p.foreR.rotation.x = -.35; p.foreL.rotation.x = -.35;
}
export function sitPose(h) {
  const p = h.userData.parts, drop = .43;
  p.legL.rotation.x = p.legR.rotation.x = -1.5; p.shinL.rotation.x = p.shinR.rotation.x = 1.5;
  p.footL.rotation.x = p.footR.rotation.x = 0;
  p.legL.position.y = p.legR.position.y = LEG_Y - drop; p.body.position.y = HIP - drop;
}
export function kneelCuffed(h) {
  const p = h.userData.parts, drop = SHIN + .04;
  p.legL.rotation.x = p.legR.rotation.x = .04; p.shinL.rotation.x = p.shinR.rotation.x = 1.53;
  p.footL.rotation.x = p.footR.rotation.x = .5;
  p.legL.position.y = p.legR.position.y = LEG_Y - drop; p.body.position.y = HIP - drop;
  p.body.rotation.set(.08, 0, 0);
  p.armR.rotation.set(.5, 0, .22); p.armL.rotation.set(.5, 0, -.22);
  p.foreR.rotation.x = p.foreL.rotation.x = -.35;
}

export function charLook(c) {
  return { skin: c.skin, hair: c.hairC, hairStyle: c.hairStyle, coat: c.coat, tie: c.tie, female: c.body === 'f', height: c.height,
    shirt: c.shirt || '#e8e2d2', pants: c.pants || '#39352f', outfit: c.outfit || 'suit', glasses: c.glasses || 'none', beard: c.beard || 'none', build: c.build || 'mid', badge: true };
}

// Boxy early-80s cars. Forward is +Z. Body and wheels move separately.
const carCache = new Map();
function wheelGeo() {
  const b = new Batch();
  b.geo(new THREE.CylinderGeometry(.37, .37, .25, 11), '#17171a', 0, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) {
    b.geo(new THREE.CylinderGeometry(.19, .19, .02, 8), '#c9c4b4', s * .13, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2);
    b.box(s * .145, 0, 0, .012, .34, .05, '#57544d');
  }
  return b.build();
}
let wheelProto = null;
// Soft dark patch under people and cars so they sit on the ground instead of floating
let blobMat = null; const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function blob(w, d) {
  if (!blobMat) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.55, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    blobMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  }
  const m = new THREE.Mesh(blobGeo, blobMat); m.scale.set(w, 1, d); m.position.y = .025; m.name = 'blob'; m.renderOrder = 1; m.raycast = () => {};
  // Never casts or takes a real shadow, even when a room switches shadows on for everything
  Object.defineProperty(m, 'castShadow', { get: () => false, set() {} }); Object.defineProperty(m, 'receiveShadow', { get: () => false, set() {} });
  return m;
}
export function makeCar(color = '#a9543a', type = 'sedan') {
  const k = color + type;
  if (!carCache.has(k)) {
    const b = new Batch(), glass = '#2d3f4a', trim = '#d6d0bd', dark = '#17171a';
    if (type === 'van') {
      b.base(0, .42, 0, 2.05, 1.72, 5.1, color);
      b.base(0, 1.42, 1.87, 1.92, .55, .08, glass);
      for (const s of [-1, 1]) b.base(s * 1.035, 1.42, 1.48, .03, .55, .9, glass);
      b.base(0, .42, -2.58, 2.08, .16, .08, trim);
      for (const s of [-1, 1]) b.base(s * .84, .82, -2.57, .24, .26, .05, '#b82d24');
    } else if (type === 'pickup') {
      b.base(0, .42, 0, 1.95, .56, 5, color);
      b.base(0, .98, .25, 1.82, .62, 1.55, color);
      b.base(0, 1.14, 1.03, 1.58, .4, .04, glass); b.base(0, 1.14, -.53, 1.5, .34, .04, glass);
      for (const s of [-1, 1]) { b.base(s * .92, 1.14, .25, .03, .36, 1.2, glass); b.base(s * .93, .98, -1.55, .09, .34, 1.85, color); b.base(s * .68, .66, -2.5, .34, .18, .04, '#b82d24'); }
      b.base(0, .98, -2.46, 1.95, .34, .08, color); b.base(0, .96, -1.55, 1.75, .03, 1.8, '#2e2b27');
      b.base(0, .38, -2.54, 2, .12, .14, trim);
    } else {
      b.base(0, .42, 0, 1.92, .58, 4.85, color);
      b.geo(new THREE.CylinderGeometry(.72, 1, .58, 4, 1).rotateY(Math.PI / 4), color, 0, 1.28, -.25, 1.3, 1, 1.75);
      b.geo(new THREE.BoxGeometry(1.34, .56, .04), glass, 0, 1.28, .83, 1, 1, 1, -.62);
      b.geo(new THREE.BoxGeometry(1.34, .56, .04), glass, 0, 1.28, -1.33, 1, 1, 1, .62);
      for (const s of [-1, 1]) b.base(s * .83, 1.08, -.25, .05, .34, 1.72, glass);
      b.base(0, 1.55, -.25, 1.34, .05, 1.8, color);
      for (const s of [-1, 1]) b.base(s * .68, .66, -2.44, .42, .18, .04, '#b82d24');
      b.base(0, .38, -2.48, 2, .12, .14, trim);
      if (type === 'wagon') {
        b.base(0, 1, -1.5, 1.74, .58, 1.9, color); b.base(0, 1.14, -2.46, 1.42, .36, .04, glass);
        for (const s of [-1, 1]) { b.base(s * .875, 1.14, -1.55, .03, .32, 1.55, glass); b.base(s * .975, .5, -.2, .03, .42, 4.3, '#7c5230'); b.base(s * .985, .69, -.2, .02, .03, 4.3, '#d7c79a'); }
      } else if (type === 'taxi') {
        b.base(0, 1.6, -.25, .78, .22, .3, '#fff0b8');
        for (const s of [-1, 1]) for (let q = 0; q < 8; q++) b.base(s * .97, q % 2 ? .62 : .71, -1.75 + q * .5, .02, .09, .5, '#1d1a17');
      } else if (type === 'cop') {
        b.base(0, 1.6, -.25, 1.26, .12, .3, '#d8d6cf'); b.base(-.38, 1.66, -.25, .46, .15, .26, '#d6281e'); b.base(.38, 1.66, -.25, .46, .15, .26, '#2452c8');
        for (const s of [-1, 1]) b.base(s * .968, .44, -.1, .02, .54, 1.75, '#ece8dd');
      }
    }
    // Chrome side trim, door seams, mirrors and a grille
    if (type !== 'van') for (const s of [-1, 1]) {
      b.base(s * .965, .66, 0, .02, .035, 4.6, trim);
      b.base(s * .962, .44, .5, .012, .5, .02, '#1d1a17'); b.base(s * .962, .44, -.95, .012, .5, .02, '#1d1a17');
      b.base(s * 1.0, .96, .72, .1, .1, .06, trim);
    }
    for (let q = -2; q <= 2; q++) b.base(q * .2, .5, 2.47, .03, .3, .03, trim);
    b.base(0, .36, 2.5, 2, .13, .14, trim);
    b.base(0, .58, 2.44, 1.1, .22, .04, dark);
    for (const s of [-1, 1]) b.base(s * .72, .58, 2.44, .32, .22, .05, '#fff2c0');
    for (const s of [-1, 1]) for (const z of [-1.55, 1.55]) b.base(s * .93, .3, z, .1, .36, .98, dark);
    const g = new THREE.Group(), body = b.build(); body.name = 'carBody'; g.add(body);
    wheelProto = wheelProto || wheelGeo();
    [[.92, 1.55], [-.92, 1.55], [.92, -1.55], [-.92, -1.55]].forEach(([x, z], i) => {
      const w = wheelProto.clone(); w.name = 'w' + i; w.position.set(x, .37, z); w.rotation.order = 'YXZ'; g.add(w);
    });
    carCache.set(k, g);
  }
  const m = carCache.get(k).clone(true);
  m.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; if (c.material === flatMat) c.material = carMat; } });
  m.add(blob(2.7, 5.9));
  m.userData.body = m.getObjectByName('carBody');
  m.userData.wheels = [0, 1, 2, 3].map(i => m.getObjectByName('w' + i));
  m.userData.spin = 0;
  return m;
}
export function bakeCar(batch, color, type, x, y, z, yaw) {
  const m = makeCar(color, type);
  m.position.set(x, y, z); m.rotation.y = yaw; m.updateMatrixWorld(true);
  m.traverse(c => { if (c.isMesh && c.name !== 'blob') batch.addMesh(c); });
  // The ground shadow can't be baked (it is see-through), so it is kept for the scene to add
  const s = blob(2.7, 5.9); s.position.set(x, y + .025, z); s.rotation.y = yaw; bakedBlobs.push(s);
}
export const bakedBlobs = [];
export function spinWheels(m, dist, steer = 0) {
  const u = m.userData; u.spin += dist / .37;
  u.wheels.forEach((w, i) => { w.rotation.x = u.spin; w.rotation.y = i < 2 ? steer : 0; });
}

// Driver's-eye interior: dashboard, wheel, coffee and a paper bag
export function makeCarInterior(color = '#c8ab70') {
  const b = new Batch();
  b.base(0, .72, .72, 1.95, .34, .95, color);
  b.base(0, .98, .83, 1.86, .1, .78, '#a98b56');
  b.base(.38, .98, .3, .6, .15, .1, '#3a3328');
  for (const x of [.2, .55]) b.geo(new THREE.CylinderGeometry(.06, .06, .02, 10), '#d8d0ba', x + .0, 1.055, .245, 1, 1, 1, Math.PI / 2);
  b.base(0, .15, -.45, 1.92, .55, 1.2, '#8f7345');
  b.base(0, 1.56, -.3, 1.92, .07, 2.1, '#6d5736');
  b.base(.02, 1.47, .62, .26, .07, .03, '#7f8a88');
  for (const s of [-1, 1]) {
    b.geo(new THREE.CylinderGeometry(.03, .045, .72, 5), '#7d6540', s * .93, 1.2, .98, 1, 1, 1, -.42);
    b.base(s * .97, .55, -.25, .05, .47, 1.75, '#9c8050');
  }
  b.geo(new THREE.CylinderGeometry(.06, .045, .15, 8), '#b7cad0', -.28, 1.1, .86);
  b.geo(new THREE.CylinderGeometry(.065, .05, .19, 8), '#8fb2bd', -.56, 1.12, .96);
  b.base(-.62, 1.03, .68, .42, .13, .26, '#c48d4b');
  b.base(-.2, 1.03, .68, .22, .05, .22, '#5a7c82');
  const g = new THREE.Group(), m = b.build({ cast: false }); g.add(m);
  const sw = new Batch();
  sw.geo(new THREE.TorusGeometry(.2, .018, 5, 16), '#2c261e');
  sw.box(0, 0, 0, .38, .03, .025, '#2c261e'); sw.box(0, -.09, 0, .03, .18, .025, '#2c261e');
  const wheel = sw.build({ cast: false }); wheel.position.set(.38, 1.0, .1); wheel.rotation.x = .34; g.add(wheel);
  g.userData.steer = wheel; g.visible = false;
  g.traverse(c => { if (c.isMesh && c.material === flatMat) c.material = actorMat; });
  return g;
}
