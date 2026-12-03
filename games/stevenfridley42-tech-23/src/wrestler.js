// 手続き生成の力士。胴体は断面プロファイルから作る一枚のメッシュ (前屈で頂点を曲げる)、手足は筋肉の膨らみを持つ回転体を 2 ボーン IK で配置。
import * as THREE from 'three';
import * as TX from './textures.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

let skinTexCache = null, hairCache = null;
function hairNormalTex() { return hairCache || (hairCache = TX.hairNormal()); }
function skinTex() { return skinTexCache || (skinTexCache = TX.skinTextures(0.15)); }
const clothCache = {};
function clothTex(silk) { return clothCache[silk] || (clothCache[silk] = TX.clothTextures(silk)); }

// 胴体の断面プロファイル [y, 横半径, 前の厚み, 後ろの厚み] (骨盤中心が y=0)
const PROFILE = [
  [-0.19, 0.0, 0.0, 0.0],
  [-0.175, 0.08, 0.05, 0.08],
  [-0.12, 0.2, 0.12, 0.2],
  [-0.03, 0.27, 0.17, 0.24],
  [0.07, 0.3, 0.22, 0.22],
  [0.18, 0.32, 0.3, 0.21],
  [0.29, 0.325, 0.34, 0.2],
  [0.39, 0.315, 0.31, 0.2],
  [0.46, 0.3, 0.255, 0.2],
  [0.52, 0.3, 0.25, 0.2],
  [0.6, 0.3, 0.235, 0.2],
  [0.67, 0.295, 0.19, 0.19],
  [0.72, 0.28, 0.15, 0.175],
  [0.775, 0.22, 0.13, 0.15],
  [0.82, 0.15, 0.11, 0.12],
  [0.88, 0.1, 0.095, 0.1],
  [0.93, 0.07, 0.07, 0.07],
  [0.94, 0.0, 0.0, 0.0],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

/** 体型 (g: 体格, fat: 脂肪, mus: 筋肉) に合わせた断面値 */
function sectionAt(y, g, fat, mus) {
  const P = PROFILE;
  let i = 0;
  while (i < P.length - 2 && y > P[i + 1][0]) i++;
  const t = Math.min(1, Math.max(0, (y - P[i][0]) / (P[i + 1][0] - P[i][0])));
  const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
  let rx = Math.max(0, catmull(a[1], b[1], c[1], d[1], t));
  let rf = Math.max(0, catmull(a[2], b[2], c[2], d[2], t));
  let rb = Math.max(0, catmull(a[3], b[3], c[3], d[3], t));
  const belly = smooth(0.0, 0.18, y) * (1 - smooth(0.42, 0.56, y));
  const chest = smooth(0.5, 0.6, y) * (1 - smooth(0.7, 0.8, y));
  rf *= 1 + (fat - 0.5) * 0.55 * belly;
  rx *= g * (1 + (fat - 0.5) * 0.12 * belly + (mus - 0.5) * 0.12 * chest);
  rf *= g; rb *= g * (1 + (fat - 0.5) * 0.1);
  return [rx, rf, rb];
}

const ROWS = 84, SEGS = 72;
function torsoGeometry(g, fat, mus) {
  const pos = [], uv = [], idx = [];
  const y0 = PROFILE[0][0], y1 = PROFILE[PROFILE.length - 1][0];
  for (let r = 0; r <= ROWS; r++) {
    // 端は細かく
    const tt = r / ROWS;
    const y = y0 + (y1 - y0) * (tt - Math.sin(tt * Math.PI * 2) * 0.03);
    const [rx, rf, rb] = sectionAt(y, g, fat, mus);
    for (let s = 0; s <= SEGS; s++) {
      const th = (s / SEGS) * Math.PI * 2;
      const sn = Math.sin(th), cs = Math.cos(th);
      const n = 2.35;
      let x = rx * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / n);
      let z = (cs > 0 ? rf : rb) * Math.sign(cs) * Math.pow(Math.abs(cs), 2 / n);
      const front = Math.max(0, cs);
      // へそ
      z -= 0.018 * g * Math.exp(-Math.pow((y - 0.2) / 0.018, 2)) * Math.exp(-Math.pow(th > Math.PI ? th - 2 * Math.PI : th, 2) / 0.006);
      // 胸の下のくびれ (腹と胸の境)
      z -= 0.022 * g * front * Math.exp(-Math.pow((y - 0.47) / 0.03, 2)) * (0.6 + fat * 0.6);
      // 大胸筋のふくらみ
      const pec = Math.exp(-Math.pow((y - 0.6) / 0.06, 2)) * Math.exp(-Math.pow((Math.abs(th > Math.PI ? th - 2 * Math.PI : th) - 0.55) / 0.3, 2));
      z += 0.025 * g * pec * front; x += 0.01 * g * pec * Math.sign(sn);
      // 背骨のくぼみ
      const back = Math.max(0, -cs);
      z += 0.012 * g * Math.pow(back, 30) * smooth(0.1, 0.3, y) * (1 - smooth(0.7, 0.8, y));
      // 脇腹の肉 (まわしの上に乗る)
      const side = Math.pow(Math.abs(sn), 4);
      x += 0.02 * g * fat * side * Math.exp(-Math.pow((y - 0.1) / 0.05, 2));
      pos.push(x, y, z);
      uv.push(s / SEGS, (y - y0) / (y1 - y0));
    }
  }
  for (let r = 0; r < ROWS; r++) for (let s = 0; s < SEGS; s++) {
    const a = r * (SEGS + 1) + s, b = a + SEGS + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** 筋肉の膨らみを持つ手足 (長さ L、y=0 から y=L へ) */
function limbGeometry(L, prof) {
  const rAt = t => {
    for (let k = 0; k < prof.length - 1; k++) if (t >= prof[k][0] && t <= prof[k + 1][0]) {
      const u = (t - prof[k][0]) / (prof[k + 1][0] - prof[k][0]);
      return prof[k][1] + (prof[k + 1][1] - prof[k][1]) * u * u * (3 - 2 * u);
    }
    return prof[prof.length - 1][1];
  };
  const pts = [];
  const r0 = rAt(0), r1 = rAt(1);
  // 両端を丸めて (カプセル状に) 関節で隣の部位と自然に重なるようにする
  for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + (k / 8) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, r0 * Math.cos(a)), r0 * Math.sin(a) * 0.9)); }
  for (let i = 1; i < 24; i++) { const t = i / 24; pts.push(new THREE.Vector2(rAt(t), t * L)); }
  for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, r1 * Math.cos(a)), L + r1 * Math.sin(a) * 0.9)); }
  const g = new THREE.LatheGeometry(pts, 32);
  g.userData.L = L;
  return g;
}

export class Wrestler {
  constructor(st, { sekitori = false, mawashi = 0x3a1452, seed = 1 } = {}) {
    this.st = st;
    this.group = new THREE.Group();
    this.body = new THREE.Group();
    this.group.add(this.body);
    this.pose = 'idle';
    this.crouch = 0; this.lean = 0; this.armL = 0; this.armR = 0;
    this.gripping = false; this.opponent = null; this.fallDir = { x: 0, y: -1 }; this.sweat = 0.1;
    this.anim = seed % 100; this.crouchS = 0; this.leanS = 0; this.fallT = 0; this.rollS = 0;

    const g = this.g = 0.86 + 0.48 * Math.min(1, Math.max(0, (st.weight - 85) / 125));
    const fat = this.fat = Math.min(1, Math.max(0, (st.weight - 95) / 120)) * (1 - st.muscle / 150);
    const mus = this.mus = st.muscle / 100;

    const tone = ((seed * 9301 + 49297) % 233280) / 233280;
    const T = skinTex();
    this.skin = new THREE.MeshPhysicalMaterial({
      map: T.map, normalMap: T.normalMap, normalScale: new THREE.Vector2(0.1, 0.1), roughnessMap: T.roughnessMap,
      color: new THREE.Color().setHSL(0.06, 0.3 - tone * 0.08, 0.8 - tone * 0.14),
      roughness: 0.62, sheen: 0.5, sheenRoughness: 0.45, sheenColor: new THREE.Color(0.85, 0.35, 0.25),
      clearcoat: 0.1, clearcoatRoughness: 0.35,
    });
    this.face = this.skin.clone();
    this.face.map = TX.faceTexture();
    this.face.normalMap = null;
    const hair = new THREE.MeshPhysicalMaterial({ color: 0x040303, roughness: 0.5, normalMap: hairNormalTex(), normalScale: new THREE.Vector2(0.6, 0.6), clearcoat: 0.25, clearcoatRoughness: 0.35, sheen: 0.3, sheenRoughness: 0.5, sheenColor: new THREE.Color(0.12, 0.1, 0.09) });
    const C = clothTex(sekitori);
    const maw = new THREE.MeshPhysicalMaterial({
      color: sekitori ? mawashi : 0x111214, roughness: sekitori ? 0.32 : 0.85, normalMap: C.normalMap, normalScale: new THREE.Vector2(0.6, 0.6),
      sheen: sekitori ? 0.8 : 0.2, sheenColor: new THREE.Color(sekitori ? 0xffffff : 0x333333), sheenRoughness: 0.3, side: THREE.DoubleSide,
    });
    this.mats = [this.skin, this.face, hair, maw];

    // 骨盤 + 胴体
    this.pelvis = new THREE.Group();
    this.body.add(this.pelvis);
    this.torsoGeo = torsoGeometry(g, fat, mus);
    this.basePos = Float32Array.from(this.torsoGeo.attributes.position.array);
    this.torso = new THREE.Mesh(this.torsoGeo, this.skin);
    this.pelvis.add(this.torso);
    this.buildMawashi(maw, sekitori);

    // 頭
    this.head = new THREE.Group();
    this.pelvis.add(this.head);
    this.buildHead(hair, sekitori);

    // 手足
    const s = g;
    this.thigh = [0, 1].map(() => this.limb(limbGeometry(0.43, [[0, 0.205 * s], [0.3, 0.195 * s], [0.75, 0.15 * s], [1, 0.11 * s]])));
    this.shin = [0, 1].map(() => this.limb(limbGeometry(0.42, [[0, 0.1 * s], [0.25, 0.122 * s], [0.62, 0.092 * s], [1, 0.06 * s]])));
    this.upper = [0, 1].map(() => this.limb(limbGeometry(0.31, [[0, 0.125 * s], [0.25, 0.118 * s], [0.6, 0.105 * s], [1, 0.078 * s]])));
    this.fore = [0, 1].map(() => this.limb(limbGeometry(0.29, [[0, 0.08 * s], [0.3, 0.085 * s], [1, 0.052 * s]])));
    const ball = r => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), this.skin); m.castShadow = true; this.body.add(m); return m; };
    this.knee = [ball(0.1 * s), ball(0.1 * s)];
    this.elbow = [ball(0.074 * s), ball(0.074 * s)];
    this.shoulder = [ball(0.1 * s), ball(0.1 * s)];
    this.foot = [0, 1].map(() => {
      const f = new THREE.Group();
      const sole = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), this.skin);
      sole.scale.set(0.068 * s + 0.018, 0.045, 0.13); sole.position.set(0, 0.01, 0.0);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), this.skin);
      ball.scale.set(0.07 * s + 0.02, 0.04, 0.06); ball.position.set(0, 0.005, 0.085);
      f.add(sole, ball);
      for (let t = 0; t < 5; t++) {
        const toe = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), this.skin);
        const r = t === 0 ? 0.019 : 0.0145 - t * 0.0012;
        toe.scale.set(r, r * 0.85, r * 1.2);
        toe.position.set((t - 2) * 0.026 * (0.8 + s * 0.3), -0.005, 0.145 - Math.abs(t - 0.6) * 0.008);
        f.add(toe);
      }
      this.body.add(f); return f;
    });
    this.hand = [0, 1].map((_, i) => {
      const sx = i === 0 ? -1 : 1;
      const h = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), this.skin); palm.scale.set(0.034, 0.07, 0.058); palm.position.y = 0.05;
      h.add(palm);
      for (let k = 0; k < 4; k++) {
        const fing = new THREE.Mesh(new THREE.CapsuleGeometry(0.0125, 0.06, 4, 8), this.skin);
        fing.position.set(-0.004, 0.13, (k - 1.5) * 0.026); fing.rotation.z = sx * 0.12;
        h.add(fing);
      }
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.045, 4, 8), this.skin); thumb.position.set(sx * 0.02, 0.07, 0.05); thumb.rotation.x = 0.7;
      h.add(thumb);
      this.body.add(h); return h;
    });

    this.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.tmp = { q: new THREE.Quaternion(), v: V3(), up: V3(0, 1, 0) };
  }

  limb(geo) { const m = new THREE.Mesh(geo, this.skin); m.userData.L = geo.userData.L; this.body.add(m); return m; }

  buildMawashi(mat, sekitori) {
    const g = this.g, fat = this.fat, mus = this.mus;
    // 帯
    const rows = 10, segs = 72, pos = [], idx = [], uv = [];
    for (let r = 0; r <= rows; r++) {
      const y = -0.06 + (r / rows) * 0.17;
      const [rx, rf, rb] = sectionAt(y, g, fat, mus);
      const pad = 0.014 + 0.004 * Math.sin((r / rows) * Math.PI);
      for (let s = 0; s <= segs; s++) {
        const th = (s / segs) * Math.PI * 2, sn = Math.sin(th), cs = Math.cos(th), n = 2.35;
        pos.push((rx + pad) * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / n), y, ((cs > 0 ? rf : rb) + pad) * Math.sign(cs) * Math.pow(Math.abs(cs), 2 / n));
        uv.push(s / segs * 4, r / rows);
      }
    }
    for (let r = 0; r < rows; r++) for (let s = 0; s < segs; s++) { const a = r * (segs + 1) + s, b = a + segs + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    this.pelvis.add(new THREE.Mesh(geo, mat));

    // 前袋〜股〜後ろへ回る布
    const path = [];
    for (let k = 0; k <= 14; k++) { const y = -0.05 - k * 0.0095; const [, rf] = sectionAt(y, g, fat, mus); path.push([0, y, rf + 0.016, 0.2 - k * 0.007]); }
    path.push([0, -0.2, 0.0, 0.085]);
    for (let k = 14; k >= 0; k--) { const y = -0.05 - k * 0.0095; const [, , rb] = sectionAt(y, g, fat, mus); path.push([0, y, -(rb + 0.016), 0.16 - k * 0.005]); }
    const sp = [], si = [];
    path.forEach(([, y, z, w], i) => { sp.push(-w / 2, y, z, w / 2, y, z); if (i) { const a = (i - 1) * 2; si.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setIndex(si); sg.computeVertexNormals();
    this.pelvis.add(new THREE.Mesh(sg, mat));

    // 後ろの結び目
    const [, , rb] = sectionAt(0.04, g, fat, mus);
    const knot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.17, 0.07, 4, 4, 2), mat);
    knot.position.set(0, 0.03, -(rb + 0.045)); this.pelvis.add(knot);
    const knot2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.05), mat);
    knot2.position.set(0, 0.0, -(rb + 0.085)); this.pelvis.add(knot2);

    // さがり
    const [, rf] = sectionAt(-0.03, g, fat, mus);
    const sagGeo = new THREE.CylinderGeometry(0.008, 0.006, 0.36, 6);
    for (let i = 0; i < 17; i++) {
      const x = (i - 8) * 0.024 * g;
      const s = new THREE.Mesh(sagGeo, mat);
      const [rxi, rfi] = sectionAt(-0.03, g, fat, mus);
      const zz = rfi * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x) / (rxi + 0.01), 2))) + 0.022;
      s.position.set(x, -0.03 - 0.17, zz);
      s.rotation.x = 0.08 + Math.random() * 0.06; s.rotation.z = (Math.random() - 0.5) * 0.08;
      this.pelvis.add(s);
    }
    void rf;
  }

  buildHead(hair, sekitori) {
    const g = this.g, fat = this.fat;
    const h = this.head;
    const geo = new THREE.SphereGeometry(1, 48, 36);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // 頭蓋 + 頬・顎 (太るほど下膨れ)
      const low = smooth(0.2, -0.9, y);
      x *= 0.1 * (1 + low * (0.12 + fat * 0.25));
      z *= 0.118 * (1 + low * 0.05);
      y *= 0.128;
      // 額を少し平らに、後頭部を張る
      if (z > 0 && y > 0.02) z -= 0.01 * smooth(0.02, 0.1, y);
      const fr = z > 0 ? 1 : 0;
      // 鼻 (鼻筋〜小鼻)
      z += fr * 0.01 * Math.exp(-(x * x) / 0.0003) * smooth(0.04, -0.01, y) * smooth(-0.045, -0.02, y);
      z += fr * 0.014 * Math.exp(-(x * x) / 0.0005) * Math.exp(-Math.pow((y + 0.024) / 0.014, 2));
      x += fr * Math.sign(x) * 0.006 * Math.exp(-Math.pow((Math.abs(x) - 0.014) / 0.008, 2)) * Math.exp(-Math.pow((y + 0.028) / 0.01, 2));
      // 眼窩・眉骨
      for (const sx of [-0.04, 0.04]) z -= fr * 0.009 * Math.exp(-((x - sx) ** 2 + (y - 0.016) ** 2) / 0.0005);
      z += fr * 0.005 * Math.exp(-Math.pow((y - 0.04) / 0.01, 2)) * Math.exp(-(x * x) / 0.004);
      // 唇
      z += fr * 0.005 * Math.exp(-(x * x) / 0.0008) * Math.exp(-Math.pow((y + 0.062) / 0.01, 2));
      // 頬と顎 (太るほどふっくら)
      z += fr * 0.008 * (0.5 + fat) * Math.exp(-Math.pow((Math.abs(x) - 0.05) / 0.025, 2)) * Math.exp(-Math.pow((y + 0.04) / 0.03, 2));
      p.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    const skull = new THREE.Mesh(geo, this.face);
    h.add(skull);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), this.skin); ear.scale.set(0.014, 0.036, 0.026); ear.position.set(sx * 0.1, 0.0, -0.008); ear.rotation.y = sx * 0.3; h.add(ear);
    }
    // 髪 (後頭部に撫でつけた鬢付け油の光沢)
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.55), hair);
    cap.scale.set(0.104, 0.128, 0.12); cap.position.set(0, 0.012, -0.012); cap.rotation.x = -0.72; h.add(cap);
    if (sekitori) {
      // 大銀杏: 頭頂の扇形
      const fan = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16), hair); fan.scale.set(0.075, 0.026, 0.06); fan.position.set(0, 0.135, 0.035); h.add(fan);
      const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.06, 6, 12), hair); stem.rotation.x = Math.PI / 2 - 0.2; stem.position.set(0, 0.125, -0.02); h.add(stem);
      const bun = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), hair); bun.scale.set(0.05, 0.038, 0.045); bun.position.set(0, 0.06, -0.12); h.add(bun);
    } else {
      // ちょんまげ
      const mage = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.06, 6, 12), hair); mage.rotation.x = Math.PI / 2 - 0.25; mage.position.set(0, 0.128, 0.015); h.add(mage);
    }
    void g;
  }

  /** 胴体を前屈・側屈させる (骨盤より上ほど大きく曲げる) */
  bendTorso(pitch, roll, breathe) {
    const pos = this.torsoGeo.attributes.position, base = this.basePos;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    for (let i = 0; i < pos.count; i++) {
      let x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
      const w = smooth(0.0, 0.55, y);
      const b = 1 + breathe * smooth(0.1, 0.4, y) * (1 - smooth(0.6, 0.8, y));
      x *= b; z *= b;
      const a = pitch * w, ca = Math.cos(a), sa = Math.sin(a);
      const py = 0.02;
      const yy = (y - py) * ca - z * sa + py, zz = (y - py) * sa + z * ca;
      const r = roll * w, cr = Math.cos(r), sr = Math.sin(r);
      pos.setXYZ(i, x * cr - (yy - py) * sr, x * sr + (yy - py) * cr + py, zz);
    }
    pos.needsUpdate = true;
    this.torsoGeo.computeVertexNormals();
    void cp; void sp;
  }

  /** 胴体上の点 (曲げ後) を骨盤ローカルで返す */
  bentPoint(x, y, z, pitch, roll) {
    const w = smooth(0.0, 0.55, y), py = 0.02;
    const a = pitch * w, ca = Math.cos(a), sa = Math.sin(a);
    const yy = (y - py) * ca - z * sa + py, zz = (y - py) * sa + z * ca;
    const r = roll * w, cr = Math.cos(r), sr = Math.sin(r);
    return V3(x * cr - (yy - py) * sr, x * sr + (yy - py) * cr + py, zz);
  }

  placeLimb(mesh, a, b) {
    const d = this.tmp.v.subVectors(b, a);
    const L = d.length();
    mesh.position.copy(a);
    mesh.quaternion.setFromUnitVectors(this.tmp.up, d.divideScalar(L || 1));
    mesh.scale.set(1, L / mesh.userData.L, 1);
  }

  static joint(a, c, l1, l2, hint) {
    const d = c.clone().sub(a);
    const dist = Math.min(Math.max(d.length(), 0.05), l1 + l2 - 0.002);
    const dn = d.normalize();
    const end = a.clone().addScaledVector(dn, dist);
    const x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
    const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const perp = hint.clone().addScaledVector(dn, -hint.dot(dn)).normalize();
    return [a.clone().addScaledVector(dn, x).addScaledVector(perp, h), end];
  }

  update(dt) {
    this.anim += dt;
    const g = this.g;
    let tc = this.crouch, tl = this.lean, roll = 0;
    let stance = (0.31 + 0.16 * this.crouchS) * g;
    const fL = V3(-stance, 0.06, -0.02), fR = V3(stance, 0.06, -0.02);
    if (this.pose === 'shiko') {
      const c = this.anim * 0.75, left = (c % 2) < 1;
      const lift = Math.pow(Math.sin((c % 1) * Math.PI), 0.8);
      tc = 0.95 - lift * 0.6; tl = 6 + lift * 6;
      roll = (left ? 1 : -1) * lift * 0.22;
      const up = V3((left ? -1 : 1) * stance * 1.3, 0.055 + lift * 0.8, 0.05);
      if (left) fL.copy(up); else fR.copy(up);
    } else if (this.pose === 'teppo') {
      tc = 0.55; tl = 10;
      const c = (this.anim * 2.2) % 2;
      this.armL = c < 1 ? Math.sin(c * Math.PI) : 0;
      this.armR = c >= 1 ? Math.sin((c - 1) * Math.PI) : 0;
    } else if (this.pose === 'shikiri') { tc = 1.05; tl = 42; }
    else if (this.pose === 'bow') { tc = 0.05; tl = 3; }
    else if (this.pose === 'idle') { tc = Math.max(this.crouch, 0.08); tl = Math.max(this.lean, 2); }

    const k = 1 - Math.exp(-8 * dt);
    this.crouchS += (tc - this.crouchS) * k;
    this.leanS += (tl - this.leanS) * k;
    this.rollS += (roll - this.rollS) * k;

    // 転倒
    if (this.pose === 'fallen') {
      this.fallT = Math.min(1, this.fallT + dt * 1.7);
      const fd = V3(this.fallDir.x, 0, this.fallDir.y);
      if (fd.lengthSq() < 0.01) fd.set(0, 0, -1);
      fd.normalize();
      // ワールド方向をグループのローカルへ
      const inv = this.group.quaternion.clone().invert();
      fd.applyQuaternion(inv);
      const axis = V3(0, 1, 0).cross(fd).normalize();
      const t = this.fallT, ang = (t * t * (3 - 2 * t)) * 1.35;
      this.body.quaternion.setFromAxisAngle(axis, ang);
    } else if (this.fallT > 0) { this.fallT = 0; this.body.quaternion.identity(); }

    const hipH = (0.9 - 0.33 * this.crouchS) * (1.02 - (g - 0.86) * 0.08);
    this.pelvis.position.set(0, hipH, 0);
    const pitch = THREE.MathUtils.degToRad(this.leanS);
    const breathe = Math.sin(this.anim * 2.3) * 0.012;
    this.bendTorso(pitch, this.rollS, breathe);
    this.pitch = pitch;

    // 頭
    const neck = this.bentPoint(0, 0.84, 0.0, pitch, this.rollS);
    this.head.position.copy(neck).add(V3(0, 0.1, 0.02));
    this.head.rotation.set(Math.max(-0.2, pitch * 0.45 - (this.pose === 'shikiri' ? 0.75 : pitch * 0.85)), 0, this.rollS);

    // 脚 (すべて body ローカル座標で計算)
    this.pelvis.updateMatrix();
    const P = this.pelvis.matrix;
    [[-1, fL], [1, fR]].forEach(([sx, f], i) => {
      const hip = V3(sx * 0.17 * g, -0.08, -0.01).applyMatrix4(P);
      const hint = V3(sx * 0.85, 0, 0.55).normalize();
      const [knee, end] = Wrestler.joint(hip, f, 0.43, 0.42, hint);
      this.placeLimb(this.thigh[i], hip, knee);
      this.placeLimb(this.shin[i], knee, end);
      this.knee[i].position.copy(knee);
      this.foot[i].position.copy(end).add(V3(0, -0.022, 0.06));
      this.foot[i].rotation.y = sx * 0.35;
    });

    // 腕
    const targets = this.handTargets(hipH);
    [-1, 1].forEach((sx, i) => {
      const sh = this.bentPoint(sx * (0.255 * g), 0.675, -0.01, pitch, this.rollS).applyMatrix4(P);
      const prev = i === 0 ? (this.hL || targets[0]) : (this.hR || targets[1]);
      const t = prev.clone().lerp(targets[i], 1 - Math.exp(-16 * dt));
      if (i === 0) this.hL = t; else this.hR = t;
      const hint = V3(sx * 0.7, -0.5, -0.45).normalize();
      const [el, hand] = Wrestler.joint(sh, t, 0.31, 0.29, hint);
      this.placeLimb(this.upper[i], sh, el);
      this.placeLimb(this.fore[i], el, hand);
      this.shoulder[i].position.copy(sh);
      this.elbow[i].position.copy(el);
      this.hand[i].position.copy(hand);
      this.hand[i].quaternion.copy(this.fore[i].quaternion);
    });

    // 汗
    for (const m of [this.skin, this.face]) { m.clearcoat = 0.08 + this.sweat * 0.85; m.roughness = 0.62 - this.sweat * 0.18; }
  }

  handTargets(hipH) {
    const g = this.g;
    let l, r;
    switch (this.pose) {
      case 'shikiri': l = V3(-0.2, 0.05, 0.62); r = V3(0.2, 0.05, 0.62); break;
      case 'shiko': l = V3(-0.3 * g, hipH - 0.32, 0.28); r = V3(0.3 * g, hipH - 0.32, 0.28); break;
      case 'fallen': l = V3(-0.6, hipH, 0.35); r = V3(0.6, hipH, 0.35); break;
      case 'fight': case 'teppo': {
        if (this.gripping && this.opponent) {
          const p = this.body.worldToLocal(this.opponent.pelvis.getWorldPosition(V3()));
          const w = 0.3 * this.opponent.g;
          return [p.clone().add(V3(-w, 0.02, 0.06)), p.clone().add(V3(w, 0.02, 0.06))];
        }
        const ch = hipH + 0.5;
        l = V3(-0.3 * g, ch - 0.08, 0.38).lerp(V3(-0.14, ch + 0.12, 0.92), this.armL);
        r = V3(0.3 * g, ch - 0.08, 0.38).lerp(V3(0.14, ch + 0.12, 0.92), this.armR);
        break;
      }
      default: l = V3(-0.43 * g, hipH - 0.16, 0.08); r = V3(0.43 * g, hipH - 0.16, 0.08);
    }
    return [l, r];
  }

  dispose() {
    this.group.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
    this.mats.forEach(m => m.dispose());
    this.group.removeFromParent();
  }
}
