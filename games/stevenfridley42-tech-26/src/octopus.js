// タコ本体：泳ぐ・歩く・ジェット・擬態・墨・足で捕まえる・成長
import {
  THREE, V3, SURFACE, BOUND, DAY_LEN, UP, clamp, lerp, smooth, rand, vnoise, scene, camera, U, P, S, toast,
} from './core.js';
import {
  worldTreasures, chests, TREASURE_TYPES, groundH, groundColor, biome, dens, DEN_R, DEN_GAP, pots, pushOutOfRocks, surfacePoint, inKelp, spawnSilt, spawnBubble,
} from './world.js';
import { prey, removePrey, PREY, sharks, eels, groupers, defeatBig, releaseBig, bossLeft } from './creatures.js';
import { sk, gainSP, addTreasure } from './progress.js';
import { Tube } from './tube.js';
import { Sfx } from './audio.js';

export const STAGES = [
  { name: '稚ダコ', xp: 0 },
  { name: '若ダコ', xp: 12 },
  { name: '一人前のタコ', xp: 35 },
  { name: '大ダコ', xp: 70 },
  { name: '海の主', xp: 120 },
];
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _fwd = new V3(), _flat = new V3(), _right = new V3(), _acc = new V3(), _rn = new V3();

// ================= 皮ふ（色が変わる） =================
const SKIN = {
  uBase: { value: new THREE.Color(0xa84c34) }, uCamoCol: { value: new THREE.Color() }, uCamo: { value: 0 },
  uWave: { value: 0 }, uPale: { value: 0 },
};
// 両面を描く：足が強く曲がって面が裏返っても透けないように
const skinMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0, color: 0xffffff, side: THREE.DoubleSide });
skinMat.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, SKIN, { uTime: U.uTime });
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec2 aSkin; varying vec2 vSkin;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkin = aSkin;');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
uniform vec3 uBase; uniform vec3 uCamoCol; uniform float uCamo; uniform float uWave; uniform float uPale; uniform float uTime;
varying vec2 vSkin;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n21(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
vec3 skinCol(){
  vec2 p = vec2(vSkin.x*28.0, vSkin.y*6.0);
  float mott = n21(p)*0.6 + n21(p*2.7+3.1)*0.4;
  vec3 base = uBase * (0.78 + mott*0.45);
  float spots = smoothstep(0.55, 0.78, n21(p*1.6+7.0));
  vec3 cam = uCamoCol * (0.72 + mott*0.55) * (1.0 - spots*0.4);
  vec3 c = mix(base, cam, uCamo);
  float chrom = step(0.8, n21(vec2(vSkin.x*90.0, vSkin.y*20.0)));
  c *= 1.0 - chrom*0.28*(0.5+0.5*sin(uTime*3.0 + vSkin.x*40.0));
  float wave = sin(vSkin.x*22.0 - uTime*7.0)*0.5+0.5;
  c *= 1.0 - uWave*wave*0.5;
  c = mix(c, vec3(0.9,0.86,0.82), uPale*0.7);
  return c;
}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 s = skinCol() * vColor.r;
  vec3 und = vec3(0.95,0.85,0.78) * vColor.r * mix(1.0, 0.8, uCamo);
  diffuseColor.rgb = mix(s, und, vColor.g*0.75); }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec2 p = vec2(vSkin.x*70.0, vSkin.y*14.0);
  float bump = (0.25 + uCamo*0.6);
  normal = normalize(normal + bump*vec3(n21(p)-0.5, n21(p+5.0)-0.5, 0.0)); }`)
    .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * 0.16;\n#include <opaque_fragment>');
};
function armColor(t, ring, i) {
  const c = Math.cos(ring * Math.PI * 2);
  const under = c < -0.35 ? 1 : 0;
  const br = 0.85 + vnoise(i * 0.9, ring * 9) * 0.3;
  return new THREE.Color(under ? 1.0 : br, under, 0);
}

// ================= 足（画面に見える6本） =================
export const armGroup = new THREE.Group();
camera.add(armGroup);
const TN = 28;
export const ARMS = [
  { base: new V3(-0.08, -0.27, -0.2), side: -1, len: 1.0, ph: 0.0, out: 0.3, fwd: 0.78, lat: 0.16, grp: 0 },
  { base: new V3(0.08, -0.27, -0.2), side: 1, len: 1.0, ph: 1.7, out: 0.3, fwd: 0.78, lat: 0.16, grp: 1 },
  { base: new V3(-0.2, -0.26, -0.14), side: -1, len: 0.95, ph: 3.1, out: 0.75, fwd: 0.55, lat: 0.45, grp: 1 },
  { base: new V3(0.2, -0.26, -0.14), side: 1, len: 0.95, ph: 4.4, out: 0.75, fwd: 0.55, lat: 0.45, grp: 0 },
  { base: new V3(-0.3, -0.25, -0.07), side: -1, len: 0.9, ph: 2.2, out: 1.2, fwd: 0.25, lat: 0.72, grp: 0 },
  { base: new V3(0.3, -0.25, -0.07), side: 1, len: 0.9, ph: 5.3, out: 1.2, fwd: 0.25, lat: 0.72, grp: 1 },
];
ARMS.forEach((A) => {
  A.tube = new Tube(TN, 10, skinMat, armColor);
  A.tube.project = true;
  for (let i = 0; i < TN; i++) { const t = i / (TN - 1); A.tube.radii[i] = 0.032 * Math.pow(1 - t, 0.9) + 0.003; }
  A.rest = Array.from({ length: TN }, () => new V3());
  A.crawl = Array.from({ length: TN }, () => new V3());
  A.foot = new V3(); A.footFrom = new V3(); A.footTo = new V3(); A.stepT = 1; A.planted = false; A.gw = 0;
  armGroup.add(A.tube.mesh);
});
// 吸盤
const SUCK_PER = TN - 5;
const suckers = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 0.8, 1, 10), new THREE.MeshStandardMaterial({ color: 0xe8c6b6, roughness: 0.45 }), ARMS.length * SUCK_PER);
suckers.frustumCulled = false;
armGroup.add(suckers);
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _sv = new V3();
function placeSuckers() {
  let k = 0;
  for (const A of ARMS) {
    const tb = A.tube;
    for (let i = 3; i < 3 + SUCK_PER; i++) {
      const th = (i % 2 ? 0.38 : -0.38);
      const r = tb.radii[i];
      _a.copy(tb.N[i]).multiplyScalar(-Math.cos(th)).addScaledVector(tb.B[i], Math.sin(th)).normalize();
      _b.copy(tb.pts[i]).addScaledVector(_a, r * 0.9);
      _q.setFromUnitVectors(UP, _a);
      const s = r * 0.36;
      _m4.compose(_b, _q, _sv.set(s, r * 0.2, s));
      suckers.setMatrixAt(k++, _m4);
    }
  }
  suckers.instanceMatrix.needsUpdate = true;
  suckers.material.color.setRGB(0.9, 0.78, 0.72).lerp(SKIN.uCamoCol.value, P.camoAmt * 0.5);
}

let swimW = 0, groundW = 0, flare = 0;
function restPose(A, time) {
  const n = TN, seg = A.len / (n - 1);
  const stream = Math.max(swimW, P.jetT > 0 ? smooth(0, 0.5, P.jetT) : 0);
  let th = lerp(0.1, 1.9, stream);
  const curl = lerp(1.25, 0.3, stream) + P.fear * 0.4;
  const amp = lerp(0.55, 0.25, stream), f = lerp(1.3, 6, stream);
  const out = A.out + flare * 0.9 * (1 - stream);
  th -= flare * 0.35 * (1 - stream);
  _a.copy(A.base);
  A.rest[0].copy(_a);
  for (let i = 1; i < n; i++) {
    const t = i / (n - 1);
    const ang = th + curl * t * t + amp * Math.sin(time * f + A.ph - t * 5) * t;
    const side = A.side * (out + 0.3 * Math.sin(time * f * 0.7 + A.ph + t * 3) * t);
    _b.set(side * 0.5, -Math.sin(ang), -Math.cos(ang)).normalize();
    _a.addScaledVector(_b, seg);
    A.rest[i].copy(_a);
  }
}
// 海底を歩く：足先を地面につけて体を運ぶ
let lastStep = 0;
const _f1 = new V3(), _f2 = new V3(), _f3 = new V3();
function footTarget(A, out) {
  _f1.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
  _f2.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
  _f3.copy(P.vel).setY(0);
  out.copy(P.pos).addScaledVector(_f1, A.fwd * P.sc).addScaledVector(_f2, A.side * A.lat * P.sc);
  out.addScaledVector(_f3, 0.4);
  out.y = P.pos.y;
  return surfacePoint(out, out);
}
function crawlPose(A, time, dt) {
  footTarget(A, _c);
  const now = U.uTime.value;
  if (!A.planted) { A.foot.copy(_c); A.footFrom.copy(_c); A.footTo.copy(_c); A.planted = true; A.stepT = 1; }
  const stepping = ARMS.filter((o) => o.stepT < 1).length;
  if (A.stepT >= 1 && A.foot.distanceTo(_c) > 0.42 * P.sc && stepping < 3 && now - lastStep > 0.035) {
    A.footFrom.copy(A.foot); A.footTo.copy(_c); A.stepT = 0; lastStep = now;
  }
  if (A.stepT < 1) {
    A.stepT = Math.min(1, A.stepT + dt / 0.18);
    const k = smooth(0, 1, A.stepT);
    A.foot.lerpVectors(A.footFrom, A.footTo, k);
    A.foot.y += Math.sin(Math.PI * k) * 0.22 * P.sc;
    if (A.stepT >= 1) {
      Sfx.step(); camBump = 0.015 * P.sc;
      if (Math.random() < 0.4) spawnSilt(A.foot, 2, 0.3);
    }
  }
  // 足先までの曲線（ローカル座標）
  const F = armGroup.worldToLocal(_d.copy(A.foot));
  const B = A.base;
  const dist = F.distanceTo(B);
  if (dist > A.len * 1.25) A.stepT = 1, A.planted = false; // 届かない→置き直し
  const c1 = _a.copy(B).add(_b.set(A.side * 0.05, -0.05, -0.18));
  const c2 = _b.copy(F); c2.y += 0.22 + Math.max(0, (B.y - F.y) * 0.1);
  const fdir = _c.copy(F).sub(B).setY(0);
  if (fdir.lengthSq() < 1e-6) fdir.set(A.side, 0, -1);
  fdir.normalize();
  const n = TN, footIdx = Math.floor(n * 0.72);
  for (let i = 0; i < n; i++) {
    const p = A.crawl[i];
    if (i <= footIdx) {
      const s = i / footIdx, u = 1 - s;
      p.set(0, 0, 0).addScaledVector(B, u * u * u).addScaledVector(c1, 3 * u * u * s).addScaledVector(c2, 3 * u * s * s).addScaledVector(F, s * s * s);
    } else {
      const s = (i - footIdx) / (n - 1 - footIdx);
      p.copy(F).addScaledVector(fdir, s * A.len * 0.28);
      p.x += Math.sin(time * 2 + A.ph + s * 4) * 0.02 * s;
      p.y += s * s * 0.06;   // 先は少しくるんと上がる
    }
  }
}
let camBump = 0;

// ================= 墨 =================
export const inks = [];
function spawnInk(pos) {
  const N = 90;
  const off = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const v = new V3(rand(-1, 1), rand(-0.7, 1), rand(-1, 1)); v.multiplyScalar(Math.cbrt(Math.random()) / Math.max(v.length(), 0.01));
    off.set([v.x, v.y, v.z], i * 3); seed[i] = Math.random();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(off, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uR: { value: 0.3 }, uOp: { value: 0.9 }, uTime: U.uTime },
    vertexShader: `uniform float uR; uniform float uTime; attribute float aSeed; varying float vS;
void main(){ vec3 p = position * uR; p += vec3(sin(uTime*0.7+aSeed*20.0), sin(uTime*0.5+aSeed*13.0)*0.6+uR*0.1, cos(uTime*0.6+aSeed*17.0)) * uR * 0.15;
  vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv; vS = aSeed;
  gl_PointSize = (0.6 + aSeed) * uR * 380.0 / max(-mv.z, 0.2); }`,
    fragmentShader: `uniform float uOp; varying float vS;
void main(){ float r = length(gl_PointCoord-0.5); if (r>0.5) discard;
  float a = pow(1.0-r*2.0, 1.5) * uOp * 0.55;
  gl_FragColor = vec4(vec3(0.03,0.025,0.035) + vS*0.02, a); }`,
    transparent: true, depthWrite: false,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  pts.position.copy(pos);
  scene.add(pts);
  inks.push({ pos: pos.clone(), pts, mat, t: 0, r: 0.3, op: 0.9, big: 1 + 0.25 * sk('ink'), life: 9 + 2 * sk('ink') });
}
function updateInks(dt) {
  for (const ink of [...inks]) {
    ink.t += dt;
    ink.r = Math.min(4.8 * ink.big, 0.4 + ink.t * 3.4) * (0.7 + 0.3 * P.sc);
    const life = ink.life;
    ink.op = 0.95 * (1 - smooth(life - 4, life, ink.t));
    ink.mat.uniforms.uR.value = ink.r;
    ink.mat.uniforms.uOp.value = ink.op;
    ink.pos.y += dt * 0.1; ink.pts.position.copy(ink.pos);
    if (ink.t > life) { scene.remove(ink.pts); ink.mat.dispose(); ink.pts.geometry.dispose(); inks.splice(inks.indexOf(ink), 1); }
  }
}
export function doInk() {
  if (!P.alive) return;
  if (P.inkCd > 0) { toast(`墨はまだたまっていない（あと${Math.ceil(P.inkCd)}秒）`); return; }
  if (P.stamina < 25) { toast('スタミナが足りない'); return; }
  P.stamina -= 25; P.inkCd = 9 - 2 * sk('ink');
  camera.getWorldDirection(_fwd);
  // 追ってくる天敵がいれば、その方向に墨を吐く（いなければ後ろ）
  let threat = null, td = 40;
  for (const s of sharks) { const d = s.pos.distanceTo(P.pos); if ((s.state === 'hunt' || s.state === 'stalk') && d < td) { td = d; threat = s; } }
  const where = threat ? _a.subVectors(threat.pos, P.pos).normalize() : _a.copy(_fwd).negate();
  spawnInk(P.pos.clone().addScaledVector(where, 1.2 * P.sc));
  P.vel.addScaledVector(_fwd, 8); P.jetT = 0.5;
  Sfx.ink(); Sfx.jet();
  P.stats.inks++;
  toast('墨をはいた！ いまのうちに逃げろ', 'good');
}

// ================= ダメージ・死 =================
export function damage(v, msg, bite = false) {
  if (!P.alive) return;
  if (S.tutorial && !S.tutorial.done) v *= 0.3;
  v *= 1 - 0.12 * sk('body');
  if (bite && !(S.tutorial && !S.tutorial.done) && Math.random() < 0.35) loseArm();
  P.hp -= v; P.hurtT = 1; P.fear = 1;
  P.sleeping = false;
  toast(msg, 'warn'); Sfx.hurt();
  if (P.hp <= 0) die(msg.replace('！', ''));
}
function die(cause) {
  if (!P.alive) return;
  P.alive = false; grab = null;
  S.onDie?.(cause);
}

// ================= 捕まえる・食べる・格闘 =================
let grab = null;
export const grabState = () => grab;
export const armsLeft = () => ARMS.filter((A) => !A.lost).length;
export function reach() { return (1.4 + 0.7 * P.sc + 0.35 * sk('reach')) * (armsLeft() < 5 ? 0.9 : 1); }
let target = null;
export const currentTarget = () => target;
export function findTarget() {
  camera.getWorldDirection(_fwd);
  let best = null, bestD = Infinity;
  const R = reach();
  const check = (o) => {
    if (o.caught) return;
    _a.subVectors(o.pos, camera.position);
    const d = _a.length();
    if (d > R + 4 + o.T.r) return;
    if (o.T.sneaky && d > 3.2 && o.fleeT <= 0) return; // ヒラメは近くでないと見えない
    const ang = Math.acos(clamp(_a.dot(_fwd) / d, -1, 1));
    const tol = Math.atan2(o.T.r + 0.25, d) + 0.08;
    if (ang < tol && d < bestD) { best = o; bestD = d; }
  };
  for (const p of prey) check(p);
  for (const t of worldTreasures) if (t.mesh.visible) check(t);
  for (const c of chests) if (!c.opened) check(c);
  for (const e of eels) if (!e.dead) check(e);
  for (const g of groupers) check(g);
  for (const s of sharks) check(s);
  target = best ? { p: best, d: bestD } : null;
  return target;
}
function pickArm(pref) {
  if (!ARMS[pref].lost) return pref;
  const i = ARMS.findIndex((A) => !A.lost && Math.sign(A.side) === Math.sign(ARMS[pref].side));
  return i >= 0 ? i : ARMS.findIndex((A) => !A.lost);
}
export function tryGrab() {
  if (!P.alive) return;
  if (grab) { if (grab.phase === 'struggle') { grab.mash++; grab.prog += 0.055 * grab.str; Sfx.grab(); } return; }
  if (!target) return;
  const p = target.p;
  if (target.d > reach() + p.T.r) { toast('とどかない…もっと近づこう'); return; }
  if (P.stage < p.T.min) {
    toast(p.kind === 'big' ? `今の体では${p.T.name}に勝てない（「${STAGES[p.T.min - 1].name}」になったら格闘できる）` : `${p.T.name}はまだ大きすぎる（${STAGES[p.T.min - 1].name}になったら）`, 'warn');
    return;
  }
  const local = armGroup.worldToLocal(p.pos.clone());
  // 奇襲：擬態したまま、気づかれる前に捕まえる
  const ambush = !p.kind && P.camoAmt > 0.6 && !(p.fleeT > 0);
  if (ambush) p.caught = true;
  grab = { prey: p, phase: 'reach', t: 0, dur: (0.12 + target.d * 0.05) * (ambush ? 0.6 : 1), prog: 0, arm: pickArm(local.x < 0 ? 0 : 1), ambush, mash: 0, biteT: 1.5 };
  P.stamina = Math.max(0, P.stamina - 3);
  Sfx.grab();
}
function levelUp() {
  while (P.stage < STAGES.length && P.xp >= STAGES[P.stage].xp) {
    P.stage++;
    const oldMax = P.maxHp;
    P.maxHp = maxHpFor();
    P.hp += P.maxHp - oldMax;
    toast(`大きくなった！ 「${STAGES[P.stage - 1].name}」`, 'grow');
    Sfx.grow();
    gainSP(1, '成長');
    const newly = Object.values(PREY).filter((t) => t.min === P.stage).map((t) => t.name);
    if (P.stage === 3) newly.push('ウツボ（格闘）');
    if (P.stage === 4) newly.push('大ハタ（格闘）');
    if (P.stage === 5) newly.push('サメ（格闘）');
    if (newly.length) setTimeout(() => toast(`${newly.join('・')}も狩れるようになった`, 'good'), 900);
    if (P.stage === 3) setTimeout(() => toast('体が大きくなり、タコツボには入れなくなった', ''), 2000);
  }
}
export const maxHpFor = () => 80 + 20 * P.stage + 15 * sk('body');
function eat(p, ambush) {
  const T = p.T;
  P.hunger = Math.min(100, P.hunger + T.food);
  P.xp += T.xp * (ambush ? 1.5 : 1); P.eaten++;
  if (P.c) P.c.eat[p.type] = (P.c.eat[p.type] || 0) + 1;
  if (T.bite && !ambush) damage(T.bite, `${T.name}のトゲが刺さった！`);
  toast(`${T.name}を食べた！ 満腹度 +${T.food}`, 'good');
  Sfx.eat();
  removePrey(p);
  if (p.type === 'clam' && P.c && Math.random() < 0.18) setTimeout(() => addTreasure(0, '貝の中から出てきた'), 600);
  levelUp();
}
function collect(t) {
  t.caught = true; t.mesh.visible = false;
  addTreasure(t.type, '拾った');
  P.xp += 0.5; levelUp();
}
function openChest(c) {
  c.opened = true; c.caught = false;
  c.lid.rotation.x = -1.9; c.gold.visible = true;
  Sfx.crack(); Sfx.ding();
  toast('宝箱が開いた！', 'grow');
  const n = 4 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) setTimeout(() => addTreasure(1 + Math.floor(Math.random() * (TREASURE_TYPES.length - 1)), '宝箱'), 500 + i * 450);
  setTimeout(() => gainSP(1, '宝箱'), 600 + n * 450);
  P.xp += 4; levelUp();
}
function winFight(c) {
  const res = defeatBig(c);
  Sfx.crack();
  if (res === 'hurt') {
    P.xp += 6; levelUp();
    toast(`キバに大きな傷をおわせた！ キバは逃げていった（あと${bossLeft()}回）`, 'grow');
    return;
  }
  P.c.wins[c.big] = (P.c.wins[c.big] || 0) + 1;
  P.hunger = Math.min(100, P.hunger + c.T.food);
  P.xp += c.T.xp;
  if (c.boss) {
    P.c.boss++;
    toast('伝説の大ザメ「キバ」をたおした！！ きみこそ海の王だ', 'grow');
    setTimeout(() => gainSP(2, 'キバをたおした'), 1200);
  } else toast(`${c.T.name}との格闘に勝った！ 満腹度 +${c.T.food}`, 'grow');
  Sfx.eat(); Sfx.grow();
  levelUp();
}
const mouthLocal = new V3(0, -0.2, -0.24);
function updateGrab(dt) {
  if (!grab) return;
  const p = grab.prey;
  grab.t += dt;
  const R = reach();
  if (!p.kind && !prey.includes(p) && grab.phase !== 'miss') { grab = null; return; }
  if (grab.phase === 'reach') {
    if (grab.t >= grab.dur) {
      if (p.pos.distanceTo(camera.position) < R * 1.3 + p.T.r) {
        p.caught = true;
        grab.t = 0;
        grab.from = armGroup.worldToLocal(p.pos.clone());
        if (grab.ambush) { P.c.ambush++; toast('奇襲成功！ 気づかれずに捕まえた（経験 ×1.5）', 'good'); }
        if (p.kind === 'big') {
          grab.phase = 'struggle'; grab.prog = 0.45;
          grab.str = (0.6 + 0.1 * P.stage) * (1 + 0.2 * sk('venom')) * (0.4 + 0.6 * armsLeft() / ARMS.length);
          toast(`${p.T.name}と格闘！ クリック連打で押さえこめ！`, 'warn');
          Sfx.hiss();
        } else if (p.T.pry) {
          grab.phase = 'pry';
          toast(p.kind === 'chest' ? 'クリック長押しでふたをこじ開けろ！' : `クリック長押しで${p.T.name}をこじ開けろ！`);
        } else grab.phase = 'pull';
      } else { grab.phase = 'miss'; grab.t = 0; toast('逃げられた！'); }
    }
  } else if (grab.phase === 'pry') {
    const rate = (1 + 0.35 * sk('venom')) * (grab.ambush ? 1.5 : 1);
    if (S.mouseDown) grab.prog += dt * rate / p.T.pry; else grab.prog = Math.max(0, grab.prog - dt * 0.4);
    if (p.kind === 'chest') p.lid.rotation.x = -grab.prog * 0.25 * (S.mouseDown ? 1 + Math.sin(grab.t * 30) * 0.3 : 1);
    else p.mesh.rotation.z = Math.sin(grab.t * 30) * 0.06 * (S.mouseDown ? 1 : 0);
    if (S.mouseDown && Math.random() < dt * 6) Sfx.crack();
    if (p.pos.distanceTo(camera.position) > R * 1.6) { p.caught = false; grab = null; toast('はなれてしまった'); return; }
    if (grab.prog >= 1) {
      if (p.kind === 'chest') { openChest(p); grab = null; return; }
      P.c.pry++;
      grab.phase = 'pull'; grab.t = 0; grab.from = armGroup.worldToLocal(p.pos.clone()); Sfx.crack();
    }
  } else if (grab.phase === 'pull') {
    const k = smooth(0, 0.5, grab.t);
    _a.copy(grab.from).lerp(mouthLocal, k);
    p.pos.copy(armGroup.localToWorld(_a.clone()));
    p.mesh.position.copy(p.pos);
    p.mesh.rotation.z = Math.sin(grab.t * 25) * 0.4 * (1 - k); // じたばた
    if (p.kind !== 'treasure') { p.mesh.scale.setScalar(1 - k * 0.5); p.anim?.((p.t += dt), 3); }
    if (grab.t > 0.5) { if (p.kind === 'treasure') collect(p); else eat(p, grab.ambush); grab = null; }
  } else if (grab.phase === 'struggle') {
    // 格闘：相手は振りほどこうとする。連打で押さえこむ
    grab.prog -= dt * 0.13 * p.T.power;
    P.vel.multiplyScalar(Math.exp(-6 * dt));
    P.vel.add(_b.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(dt * 6 * p.T.power));
    camBump = Math.max(camBump, 0.03 * Math.abs(Math.sin(grab.t * 20)));
    grab.biteT -= dt;
    if (grab.biteT < 0) { grab.biteT = rand(1.4, 2.4); damage(4 * p.T.power, `${p.T.name}が暴れてかみついた！`); }
    if (!P.alive) { releaseBig(p); grab = null; return; }
    if (grab.prog >= 1) { winFight(p); grab = null; }
    else if (grab.prog <= 0) {
      releaseBig(p);
      grab = null;
      P.vel.addScaledVector(_b.subVectors(P.pos, p.pos).normalize(), 6);
      damage(10 * p.T.power, `${p.T.name}にふりほどかれた！`, true);
    }
  } else if (grab.phase === 'miss') {
    if (grab.t > 0.3) grab = null;
  }
}
// 腕を失う（ほかの生き物にかまれたとき）
function loseArm() {
  if (armsLeft() <= 4) return;
  const cand = ARMS.map((A, i) => i).filter((i) => !ARMS[i].lost && !(grab && grab.arm === i));
  if (!cand.length) return;
  const A = ARMS[cand[Math.floor(Math.random() * cand.length)]];
  A.lost = true; A.grow = 0;
  setTimeout(() => toast('腕を1本くいちぎられた！ 力と届く距離が落ちる（しばらくすると生えてくる）', 'warn'), 400);
}

// ================= 足の更新 =================
const _tip = new V3(), _ctrl = new V3(), _bz = new V3(), _w = new V3(), _inv = new THREE.Matrix4();
function updateArms(dt) {
  armGroup.scale.setScalar(P.sc);
  armGroup.updateMatrixWorld(true);
  const fwdSpeed = Math.max(0, P.vel.dot(_fwd));
  const crawling = (P.onGround || P.onRock) && P.jetT <= 0;
  swimW = lerp(swimW, crawling ? 0 : clamp(fwdSpeed / 8, 0, 1), 1 - Math.exp(-4 * dt));
  groundW = lerp(groundW, crawling ? 1 : 0, 1 - Math.exp(-(crawling ? 5 : 8) * dt));
  flare = Math.max(0, flare - dt * 1.5);
  const time = U.uTime.value;
  ARMS.forEach((A, ai) => {
    restPose(A, time);
    if (groundW > 0.02) crawlPose(A, time, dt); else A.planted = false;
    const pts = A.tube.pts;
    const isGrab = grab && grab.arm === ai && grab.phase !== 'miss';
    if (isGrab) {
      const g = armGroup.worldToLocal(_tip.copy(grab.prey.pos));
      const ext = grab.phase === 'reach' ? smooth(0, grab.dur, grab.t) : 1;
      _ctrl.copy(A.base).lerp(g, 0.5); _ctrl.y -= 0.1; _ctrl.x += A.side * 0.05;
      for (let i = 0; i < TN; i++) {
        const s = i / (TN - 1), u = 1 - s;
        _bz.set(0, 0, 0).addScaledVector(A.base, u * u).addScaledVector(_ctrl, 2 * u * s).addScaledVector(g, s * s);
        _bz.x += Math.sin(time * 25 - s * 8) * 0.012 * s * u;
        pts[i].copy(A.rest[i]).lerp(_bz, ext);
      }
    } else {
      const k = 1 - Math.exp(-16 * dt);
      for (let i = 0; i < TN; i++) {
        _a.copy(A.rest[i]).lerp(A.crawl[i], groundW);
        pts[i].lerp(_a, k);
      }
    }
    // 足が海底や岩の中にもぐりこまないように押し上げる
    _inv.copy(armGroup.matrixWorld).invert();
    for (let i = 1; i < TN; i++) {
      _w.copy(pts[i]).applyMatrix4(armGroup.matrixWorld);
      const rr = A.tube.radii[i] * P.sc + 0.01;
      const gmin = groundH(_w.x, _w.z) + rr;
      let moved = false;
      if (_w.y < gmin) { _w.y = gmin; moved = true; }
      if (pushOutOfRocks(_w, rr)) moved = true;
      if (moved) pts[i].copy(_w.applyMatrix4(_inv));
    }
    if (A.lost) {
      // 失った腕：短くなって、少しずつ生えてくる
      A.grow += dt / (80 / (1 + 0.7 * sk('regen')));
      if (A.grow >= 1) { A.lost = false; toast('腕が生えそろった！', 'good'); }
      const L = 0.12 + 0.88 * smooth(0, 1, A.grow);
      for (let i = 1; i < TN; i++) pts[i].sub(pts[0]).multiplyScalar(L).add(pts[0]);
    }
    A.tube.update(UP);
  });
  placeSuckers();
}

// ================= プレイヤー更新 =================
let bubbleTimer = 0, heartTimer = 0, wasSleeping = false, siltTimer = 0;
export function updatePlayer(dt) {
  const keys = S.keys;
  const cur = STAGES[P.stage - 1].xp, next = STAGES[P.stage] ? STAGES[P.stage].xp : cur + 1;
  const prog = P.stage < STAGES.length ? clamp((P.xp - cur) / (next - cur), 0, 1) : 0;
  P.sc = lerp(P.sc, 1 + 0.5 * (P.stage - 1 + prog * 0.6), 1 - Math.exp(-1.5 * dt));
  const rad = 0.3 * P.sc;

  P.sleeping = P.inDen && keys.KeyZ && P.alive && P.hunger > 8;
  const cs = Math.cos(P.pitch);
  _fwd.set(-Math.sin(P.yaw) * cs, Math.sin(P.pitch), -Math.cos(P.yaw) * cs);
  _flat.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
  _right.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
  const crawling = (P.onGround || P.onRock) && !keys.Space && P.jetT <= 0;
  _acc.set(0, 0, 0);
  if (!P.sleeping && P.alive) {
    const mv = crawling && P.pitch < 0.45 ? _flat : _fwd;   // 歩くときは前後左右だけ
    if (keys.KeyW) _acc.add(mv);
    if (keys.KeyS) _acc.sub(mv);
    if (keys.KeyD) _acc.add(_right);
    if (keys.KeyA) _acc.sub(_right);
    if (keys.Space) _acc.y += 1;
    if (keys.KeyC) _acc.y -= 1;
  }
  const moving = _acc.lengthSq() > 0;
  if (moving) _acc.normalize();
  const sizeK = 0.85 + 0.15 * P.sc;
  // 岩に張りつく：岩の面に沿って登れる
  if (crawling && P.onRock && moving) {
    _acc.addScaledVector(_rn, -_acc.dot(_rn)).normalize();
    if (_acc.lengthSq() < 0.01 && keys.KeyW) _acc.copy(UP);
  }
  let acc = (crawling ? 5.8 : 5.5) * sizeK;
  if (P.camo) acc *= 0.45 + 0.1 * sk('camo');
  acc *= 0.82 + 0.18 * armsLeft() / ARMS.length;
  P.vel.addScaledVector(_acc, acc * dt);
  // ジェット噴射（ぐっと縮んで、ぶわっと進む）
  P.pulseT -= dt; P.jetT = Math.max(0, P.jetT - dt);
  const shift = keys.ShiftLeft || keys.ShiftRight;
  const jetCost = 8 - 1.5 * sk('jet');
  if (shift && P.alive && !P.sleeping && P.pulseT <= 0 && P.stamina >= jetCost && !(grab && grab.phase === 'struggle')) {
    const dir = moving ? _acc.clone() : _fwd.clone();
    if (crawling && !moving) dir.copy(_fwd);
    P.vel.addScaledVector(dir, 6.5 * sizeK * (1 + 0.15 * sk('jet')));
    P.stamina -= jetCost; P.pulseT = 0.55; P.jetT = 0.5; flare = 1;
    jetKick = 1;
    Sfx.jet(); P.stats.jets++;
    for (let i = 0; i < 9; i++) spawnBubble(_a.copy(P.pos).addScaledVector(dir, -0.5 * P.sc).add(new V3(rand(-0.25, 0.25), rand(-0.3, 0.1), rand(-0.25, 0.25)).multiplyScalar(P.sc)), _b.copy(dir).multiplyScalar(-rand(2, 4)), 0.04 * P.sc);
    if (P.pos.y - groundH(P.pos.x, P.pos.z) < 2.5 * P.sc) spawnSilt(_a.set(P.pos.x, groundH(P.pos.x, P.pos.z), P.pos.z), 30, 1.4);
    if (P.camo) { P.camo = false; toast('ジェットで擬態がとけた'); }
  } else if (shift && P.stamina < jetCost && P.pulseT <= 0 && moving) { P.pulseT = 0.8; toast('スタミナ切れ…'); }
  if (!P.jetT) P.stamina = Math.min(100, P.stamina + (P.inDen ? 20 : 12) * dt);
  // 浮力と抵抗
  if (crawling) {
    if (P.onRock) P.vel.addScaledVector(_rn, -2.5 * dt); else P.vel.y -= 3 * dt;
    P.vel.multiplyScalar(Math.exp(-(moving ? 3.2 : 6) * dt));
  } else {
    if (!moving || _acc.y <= 0) P.vel.y -= 0.9 * dt;
    P.vel.multiplyScalar(Math.exp(-(P.jetT > 0 ? 1.0 : 1.6) * dt));
  }
  P.pos.addScaledVector(P.vel, dt);

  // ---- 当たり判定 ----
  const gh = groundH(P.pos.x, P.pos.z);
  if (P.pos.y < gh + rad) { P.pos.y = gh + rad; if (P.vel.y < 0) P.vel.y = 0; }
  P.onGround = P.pos.y < gh + rad + 0.2;
  if (P.pos.y > SURFACE - 0.6) { P.pos.y = SURFACE - 0.6; P.vel.y = Math.min(P.vel.y, 0); }
  P.pos.x = clamp(P.pos.x, -BOUND, BOUND); P.pos.z = clamp(P.pos.z, -BOUND, BOUND);
  _c.copy(P.pos);
  P.onRock = pushOutOfRocks(_c, rad + 0.22, _rn);
  if (pushOutOfRocks(P.pos, rad, _d)) { const vn = P.vel.dot(_d); if (vn < 0) P.vel.addScaledVector(_d, -vn); }
  // 巣
  P.inDen = false;
  for (const dn of dens) {
    if (Math.abs(P.pos.x - dn.c.x) > DEN_R + 3 || Math.abs(P.pos.z - dn.c.z) > DEN_R + 3) { dn.inside = false; continue; }
    const lx0 = P.pos.x - dn.c.x, lz0 = P.pos.z - dn.c.z, ly = P.pos.y - dn.c.y;
    const cr = Math.cos(-dn.rot), sr = Math.sin(-dn.rot);
    const lx = lx0 * cr + lz0 * sr, lz = -lx0 * sr + lz0 * cr;
    const dist = Math.hypot(lx, ly, lz);
    if (ly < -0.8 || dist > DEN_R + 2) { dn.inside = false; continue; }
    let phi = Math.atan2(lz, -lx); if (phi < 0) phi += Math.PI * 2;
    const horiz = Math.hypot(lx, lz) / Math.max(dist, 0.01);
    const inOpen = phi > Math.PI * 2 - DEN_GAP + 0.12 && phi < Math.PI * 2 - 0.12 && horiz > 0.55;
    const band = rad + 0.35;
    if (!inOpen && Math.abs(dist - DEN_R) < band) {
      const k = (dn.inside ? DEN_R - band : DEN_R + band) / Math.max(dist, 0.01);
      _a.set(lx0, ly, lz0).multiplyScalar(k);
      P.pos.set(dn.c.x + _a.x, dn.c.y + _a.y, dn.c.z + _a.z);
      P.vel.multiplyScalar(0.5);
    }
    const d2 = P.pos.distanceTo(dn.c);
    dn.inside = d2 < DEN_R;
    if (d2 < DEN_R - 0.4) P.inDen = true;
  }
  // タコツボ
  P.inPot = false;
  for (const pt of pots) {
    if (Math.abs(pt.c.x - P.pos.x) > 3 || Math.abs(pt.c.z - P.pos.z) > 3) continue;
    const d = pt.c.distanceTo(P.pos);
    if (P.stage <= 2) { if (d < 0.75) P.inPot = true; }
    else if (d < 0.8 + rad) { _a.subVectors(P.pos, pt.c).normalize(); P.pos.copy(pt.c).addScaledVector(_a, 0.8 + rad); }
  }
  P.inKelp = inKelp(P.pos.x, P.pos.y, P.pos.z);
  P.inInk = inks.some((k) => k.op > 0.3 && k.pos.distanceTo(P.pos) < k.r * 0.9);

  // ---- 擬態と見つかりやすさ ----
  P.camoAmt = clamp(P.camoAmt + (P.camo ? dt / (1 - 0.22 * sk('camo')) : -dt / 0.5), 0, 1);
  const spd = P.vel.length();
  let vis = 1 - P.camoAmt * ((P.onGround || P.onRock) ? 0.9 : 0.55) * (1 - clamp(spd / (4 + 2 * sk('camo')), 0, 0.75 - 0.15 * sk('camo')));
  if (P.inKelp) vis *= 0.6;
  if (P.jetT > 0) vis = 1;
  if (P.inDen) vis = 0.05;
  if (P.inPot) vis = Math.min(vis, 0.08);
  if (P.inInk) vis = 0;
  P.vis = vis;
  if (vis < 0.2) P.stats.hidden += dt; else P.stats.hidden = 0;
  // 体の色：まわりの景色に合わせる
  const camoCol = SKIN.uCamoCol.value;
  if (P.inKelp) camoCol.setRGB(0.36, 0.4, 0.16);
  else if (P.onRock) camoCol.setRGB(0.42, 0.4, 0.36);
  else groundColor(P.pos.x, P.pos.z, camoCol);
  SKIN.uCamo.value = P.camoAmt * 0.95;
  P.fear = Math.max(S.hunted ? 1 : 0, P.fear - dt * 0.4);
  SKIN.uPale.value = P.fear * (1 - P.camoAmt) * (0.6 + 0.4 * Math.sin(U.uTime.value * 9));
  SKIN.uWave.value = lerp(SKIN.uWave.value, target && !P.camo && !grab ? 1 : 0, dt * 3);

  // ---- 空腹・体力・時間 ----
  const tut = S.tutorial && !S.tutorial.done;
  const tScale = P.sleeping ? 20 : 1;
  P.time += dt * tScale;
  const drain = tut ? 0 : (0.4 + 0.06 * P.stage) * (P.camo ? 1.35 : 1) * (P.sleeping ? 0.25 : 1) * (P.inDen && !moving ? 0.6 : 1);
  P.hunger = Math.max(0, P.hunger - drain * dt * tScale);
  if (P.hunger <= 0) { P.hp -= 2.5 * dt; if (Math.random() < dt * 0.15) toast('おなかがすいて力が出ない…', 'warn'); if (P.hp <= 0) die('飢え'); }
  else if (P.hunger > 40) P.hp = Math.min(P.maxHp, P.hp + (P.inDen ? 5 : P.inPot ? 2.5 : 1.2) * (1 + 0.5 * sk('regen')) * dt * (P.sleeping ? tScale * 0.25 : 1));
  P.inkCd = Math.max(0, P.inkCd - dt);
  P.hurtT = Math.max(0, P.hurtT - dt * 2.5);
  if (wasSleeping && !P.sleeping && P.inDen && keys.KeyZ && P.hunger <= 8) toast('おなかがすいて目がさめた', 'warn');
  wasSleeping = P.sleeping;

  // ---- カメラ ----
  camBump = Math.max(0, camBump - dt * 0.12);
  jetKick = Math.max(0, jetKick - dt * 2.5);
  camera.position.copy(P.pos);
  camera.position.y += Math.sin(P.time * 1.3) * 0.015 * P.sc * (crawling ? 0.3 : 1) - camBump;
  const roll = clamp(-P.vel.dot(_right) * 0.012, -0.07, 0.07);
  camRoll = lerp(camRoll, roll, 1 - Math.exp(-4 * dt));
  camera.rotation.set(P.pitch, P.yaw, Math.sin(P.time * 0.9) * 0.012 + camRoll);
  const fovT = S.settings.fov + jetKick * 9 + (P.jetT > 0 ? 4 : 0);
  if (Math.abs(camera.fov - fovT) > 0.01) { camera.fov = lerp(camera.fov, fovT, 1 - Math.exp(-6 * dt)); camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld();

  // ---- 泡・砂・音 ----
  bubbleTimer -= dt;
  if (bubbleTimer < -rand(2.5, 5)) {
    bubbleTimer = 0;
    for (let i = 0; i < 3; i++) spawnBubble(_a.copy(P.pos).addScaledVector(_fwd, 0.4).add(new V3(rand(-0.3, 0.3), -0.1, rand(-0.3, 0.3))), new V3(0, 0.5, 0), 0.03 * P.sc);
    Sfx.bubble();
  }
  siltTimer -= dt;
  if (crawling && moving && siltTimer < 0) { siltTimer = 0.25; spawnSilt(_a.set(P.pos.x, gh, P.pos.z), 1, 0.25); }
  if (S.hunted) { heartTimer -= dt; if (heartTimer < 0) { heartTimer = 0.7; Sfx.heart(); } }
  // チュートリアル用の記録
  if (moving) P.stats.dist += spd * dt;
  if (crawling && moving && !P.inDen) P.stats.crawl += spd * dt;
}
let jetKick = 0, camRoll = 0;
export function updateOctopus(dt) {
  updatePlayer(dt);
  updateInks(dt);
  findTarget();
  updateGrab(dt);
  updateArms(dt);
}
export function look(dx, dy) {
  const k = 0.0022 * S.settings.sens;
  P.yaw -= dx * k;
  P.pitch = clamp(P.pitch - dy * k * (S.settings.invert ? -1 : 1), -1.5, 1.5);
  P.stats.look += Math.abs(dx * k) + Math.abs(dy * k);
}
export function resetPlayer(den) {
  P.pos.set(den.c.x, den.c.y + 1, den.c.z);
  P.vel.set(0, 0, 0);
  P.yaw = Math.atan2(-den.openDir.x, -den.openDir.z); P.pitch = -0.15;
  Object.assign(P, { hp: 100, maxHp: 100, hunger: 85, stamina: 100, xp: 0, stage: 1, sc: 1, camo: false, camoAmt: 0, inkCd: 0, eaten: 0, alive: true, time: DAY_LEN * 0.08, hurtT: 0, fear: 0, jetT: 0, pulseT: 0 });
  P.stats = { look: 0, dist: 0, jets: 0, crawl: 0, inks: 0, hidden: 0 };
  grab = null;
  for (const k of inks) scene.remove(k.pts);
  inks.length = 0;
  ARMS.forEach((A) => { A.planted = false; A.lost = false; A.grow = 1; });
}
export function forceEat(p) { eat(p); }
export const _debug = { loseArm, levelUp };
