// 学校マップの3D表示。街（world3d.js）と同じ使い方ができるようにしてある。
// 今いる階より上の階は消して、天井なしで中を見下ろせるようにする。
import * as THREE from 'three';
import { toon, labelSprite } from './world3d.js';
import { FH, FLOORS } from './shared/school.js';

function inst(geo, mat, list, setter, shadow) {
  if (!list.length) { const g = new THREE.Group(); g.userData.empty = true; return g; }
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler();
  list.forEach((o, i) => {
    e.set(0, 0, 0); s.set(1, 1, 1); col.setHex(0xffffff);
    const r = setter(o, p, s, e, col, i);
    q.setFromEuler(e); m4.compose(p, q, s);
    mesh.setMatrixAt(i, m4);
    if (r !== false) mesh.setColorAt(i, col);
  });
  mesh.castShadow = !!shadow; mesh.receiveShadow = true;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}
function merge(parts) {
  const geos = parts.map(g => g.index ? g.toNonIndexed() : g);
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}
const bx = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const UNIT = bx(1, 1, 1, 0, 0.5, 0);   // 足元が原点の箱

const RY = FLOORS * FH, GH = 9;
// 部屋の床の色
const FLOORC = { class: 0xd9ad78, computer: 0xb8c4cc, art: 0xd2b48c, music: 0xa86a4c, broadcast: 0x8a9aa6, library: 0x9c5b52, library2: 0x9c5b52,
  science: 0xc9d3d6, kitchen: 0xe8e2d0, staff: 0xc2b59b, principal: 0x7d3f3f, nurse: 0xe3efef, locker: 0xbfc8cc, hall: 0xc8c2b8, store: 0xe0cfa8, toilet: 0xdbe6ec };

export function buildSchoolScene(world, quality) {
  const low = quality === 'low';
  const scene = new THREE.Scene();
  const SKY = new THREE.Color(0xbfe3ff);
  scene.background = SKY.clone();
  scene.fog = new THREE.Fog(0xcfe9ff, 140, low ? 380 : 520);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xc9a98a, 1.55); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d4, 1.5);
  sun.position.set(40, 90, 30); scene.add(sun); scene.add(sun.target);
  if (!low) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 10; sc.far = 260;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  }
  // 階ごとのグループ（0=1階 … 3=屋上）
  const groups = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); scene.add(g); return g; });
  const gOf = (y, x = 0) => x > 46.2 ? 0 : Math.max(0, Math.min(3, Math.floor((y + 0.05) / FH)));
  const split = (list, fy) => { const out = [[], [], [], []]; for (const o of list) out[fy(o)].push(o); return out; };
  const addSplit = (list, fy, geo, mat, setter, shadow) => { split(list, fy).forEach((l, k) => { if (l.length) groups[k].add(inst(geo, mat, l, setter, shadow)); }); };
  const dec = (k) => world.decor.filter(d => d.kind === k);

  // ---------------- 外：校庭・空・まわりの木 ----------------
  const outside = new THREE.Group(); scene.add(outside);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), toon(0x8cc56a)); grass.position.y = -0.03; grass.receiveShadow = true; outside.add(grass);
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(150, 80).rotateX(-Math.PI / 2), toon(0xd8b483)); yard.position.set(10, -0.02, 62); yard.receiveShadow = true; outside.add(yard);
  const track = new THREE.Mesh(new THREE.RingGeometry(22, 26, 48).rotateX(-Math.PI / 2), toon(0xc86a44)); track.scale.set(1.6, 1, 1); track.position.set(10, -0.01, 64); outside.add(track);
  // 校庭のサッカーゴール・鉄棒
  for (const sx of [-1, 1]) { const goal = new THREE.Mesh(merge([bx(0.12, 2.2, 0.12, 0, 1.1, -3), bx(0.12, 2.2, 0.12, 0, 1.1, 3), bx(0.12, 0.12, 6.1, 0, 2.2, 0)]), toon(0xffffff)); goal.position.set(10 + sx * 30, 0, 64); outside.add(goal); }
  { const bar = new THREE.Mesh(merge([bx(0.1, 1.6, 0.1, -3, 0.8, 0), bx(0.1, 1.6, 0.1, 0, 0.8, 0), bx(0.1, 1.6, 0.1, 3, 0.8, 0), bx(6.1, 0.06, 0.06, 0, 1.55, 0)]), toon(0x90a4ae)); bar.position.set(-40, 0, 40); outside.add(bar); }
  // 木（校舎のまわり・校庭のふち）
  const trees = [];
  for (let i = 0; i < 26; i++) trees.push({ x: -60 + i * 6.5, z: 102 + (i % 2) * 3 });
  for (let i = 0; i < 18; i++) trees.push({ x: -62 + i * 9, z: -32 - (i % 3) * 3 });
  for (let i = 0; i < 9; i++) trees.push({ x: -62, z: -26 + i * 12 }, { x: 96, z: -26 + i * 12 });
  outside.add(inst(new THREE.CylinderGeometry(0.3, 0.4, 3, 6).translate(0, 1.5, 0), toon(0x7a5230), trees, (t, p) => { p.set(t.x, 0, t.z); return false; }, true));
  outside.add(inst(new THREE.IcosahedronGeometry(2.6, 0).translate(0, 4.6, 0), toon(0x5fae4f), trees, (t, p, s, e, c) => { p.set(t.x, 0, t.z); const k = 0.85 + ((t.x * 7 + t.z * 3) % 5) / 10; s.set(k, k * 1.1, k); c.setHex([0x5fae4f, 0x6dbb55, 0xf4a6c0, 0x58a048][Math.abs(Math.round(t.x + t.z)) % 4]); }, true));
  // 校門とフェンス
  { const gate = new THREE.Mesh(merge([bx(1, 2.4, 1, -5, 1.2, 0), bx(1, 2.4, 1, 5, 1.2, 0)]), toon(0xbdb5a6)); gate.position.set(10, 0, 104); outside.add(gate); }
  const sign = labelSprite('ひかり台小学校', '#222', 'rgba(255,255,255,0.92)', 40); sign.scale.set(sign.userData.aspect * 0.9, 0.9, 1); sign.position.set(5, 2.9, 104.6); outside.add(sign);
  // 雲
  const cloudMat = toon(0xffffff, { transparent: true, opacity: 0.92 });
  for (let i = 0; i < 14; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(14 + (i % 4) * 4, 0), cloudMat); const a = i * 0.45; c.scale.set(1.8, 0.5, 1); c.position.set(Math.cos(a) * 320, 90 + (i % 3) * 12, Math.sin(a) * 320); outside.add(c); }

  // ---------------- 床 ----------------
  // 1階の床（校舎・体育館）
  const floor0 = new THREE.Mesh(new THREE.PlaneGeometry(92, 38).rotateX(-Math.PI / 2), toon(0xd5c2a3)); floor0.position.set(0, 0.005, 0); floor0.receiveShadow = true; groups[0].add(floor0);
  // 部屋ごとの床の色・廊下
  const patches = [];
  for (const r of world.rooms) patches.push({ x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, y: r.k * FH, c: FLOORC[r.type] || FLOORC.toilet, k: r.k });
  for (let k = 0; k < FLOORS; k++) patches.push({ x0: -46, x1: 46, z0: -3, z1: 3, y: k * FH, c: 0xc5ced4, k });
  addSplit(patches, (p) => p.k, new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), toon(0xffffff), (p, pos, s, e, c) => { pos.set((p.x0 + p.x1) / 2, p.y + 0.02, (p.z0 + p.z1) / 2); s.set(p.x1 - p.x0 - 0.1, 1, p.z1 - p.z0 - 0.1); c.setHex(p.c); });
  // 廊下の真ん中の線
  addSplit([0, 1, 2].map(k => ({ k })), (p) => p.k, bx(76, 0.01, 0.12), toon(0xe9eef1), (p, pos) => { pos.set(0, p.k * FH + 0.03, 0); return false; });
  // 2階・3階・屋上の床板（下から見ると天井）
  const slabMat = [toon(0xe3dccf), toon(0xe3dccf), toon(0xd5c2a3), toon(0xf4f1ea), toon(0xe3dccf), toon(0xe3dccf)];
  const roofMat = [toon(0xcfc8bb), toon(0xcfc8bb), toon(0xa9b1b6), toon(0xf4f1ea), toon(0xcfc8bb), toon(0xcfc8bb)];
  for (const s of world.surfs) {
    if (s.kind !== 'flat') continue;
    const k = gOf(s.base, s.x);
    const th = s.landing || s.gallery ? 0.25 : 0.32;
    const m = new THREE.Mesh(new THREE.BoxGeometry(s.w, th, s.d), s.base >= RY - 0.1 ? roofMat : s.landing ? [toon(0xd0ccc4), toon(0xd0ccc4), toon(0xbfc5c9), toon(0xe0dcd4), toon(0xd0ccc4), toon(0xd0ccc4)] : s.gallery ? [toon(0xa1887f), toon(0xa1887f), toon(0xc8a27a), toon(0xa1887f), toon(0xa1887f), toon(0xa1887f)] : slabMat);
    m.position.set(s.x, s.base - th / 2, s.z); m.receiveShadow = true; m.castShadow = !low;
    groups[k].add(m);
  }
  // 屋上の床のタイル目地
  { const lines = []; for (let x = -44; x <= 44; x += 4) lines.push({ x, w: 0.06, d: 37 }); for (let z = -18; z <= 18; z += 4) lines.push({ x: 0, w: 91, d: 0.06, z });
    groups[3].add(inst(UNIT, toon(0x9aa2a7), lines, (l, p, s) => { p.set(l.x, RY + 0.005, l.z || 0); s.set(l.w, 0.01, l.d); return false; })); }

  // ---------------- 階段（段）----------------
  const steps = [];
  for (const s of world.surfs) {
    if (s.kind !== 'ramp' || !s.stair) continue;
    const n = Math.max(3, Math.round(s.rise / 0.21));
    const along = s.dir === '+x' || s.dir === '-x' ? 'x' : 'z', sign = s.dir[0] === '+' ? 1 : -1;
    const L = along === 'x' ? s.w : s.d, W = along === 'x' ? s.d : s.w;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, off = (t - 0.5) * L * sign;
      const top = s.base + s.rise * (i + 1) / n;
      steps.push({ x: along === 'x' ? s.x + off : s.x, z: along === 'z' ? s.z + off : s.z, top, h: Math.min(top - s.base + 0.05, 0.45), lx: along === 'x' ? L / n : W, lz: along === 'z' ? L / n : W, k: gOf(s.base, s.x), c: i % 2 ? 0xbfc5c9 : 0xc9cfd3 });
    }
    // 段の下の斜めの板
    const len = Math.hypot(L, s.rise), ang = Math.atan2(s.rise, L);
    const m = new THREE.Mesh(new THREE.BoxGeometry(along === 'x' ? len : W, 0.25, along === 'z' ? len : W), toon(0xd9d4ca));
    m.position.set(s.x, s.base + s.rise / 2 - 0.3, s.z);
    if (along === 'z') m.rotation.x = -ang * sign; else m.rotation.z = ang * sign;
    m.castShadow = !low; groups[gOf(s.base, s.x)].add(m);
  }
  addSplit(steps, (s) => s.k, UNIT, toon(0xffffff), (s, p, sc, e, c) => { p.set(s.x, s.top - s.h, s.z); sc.set(s.lx, s.h, s.lz); c.setHex(s.c); }, true);
  // すべり止め（段の先の黄色い線）
  addSplit(steps, (s) => s.k, UNIT, toon(0xf4c430), (s, p, sc) => { p.set(s.x, s.top, s.z); sc.set(s.lx * 0.98, 0.012, s.lz * 0.98); return false; });

  // ---------------- 壁・家具・柵 ----------------
  const walls = world.boxes.filter(b => b.kind === 'wall' || b.kind === 'rail');
  addSplit(walls, (b) => gOf(b.y0, b.x), UNIT, toon(0xffffff), (b, p, s, e, c) => { p.set(b.x, b.y0, b.z); s.set(b.w, b.h - b.y0 - (b.x < 46.2 && Math.abs(b.h / FH - Math.round(b.h / FH)) < 0.01 ? 0.05 : 0), b.d); c.setHex(b.kind === 'rail' ? 0xd7ccc8 : b.c); }, true);
  // 幅木（壁の足元の濃い線）
  const skirt = walls.filter(b => b.y0 % FH < 0.01 || b.x > 46);
  addSplit(skirt, (b) => gOf(b.y0, b.x), UNIT, toon(0x8d6e63), (b, p, s) => { p.set(b.x, b.y0, b.z); s.set(b.w + (b.w < 1 ? 0.04 : 0), 0.13, b.d + (b.d < 1 ? 0.04 : 0)); return false; });
  // 腰壁の線（廊下側の壁の高さ1mあたり）
  addSplit(walls.filter(b => b.kind === 'wall' && b.y0 % FH < 0.01 && b.h - b.y0 > 2), (b) => gOf(b.y0, b.x), UNIT, toon(0xd9cdb8), (b, p, s) => { p.set(b.x, b.y0 + 0.95, b.z); s.set(b.w + (b.w < 1 ? 0.03 : 0), 0.08, b.d + (b.d < 1 ? 0.03 : 0)); return false; });
  // 柵（半透明の金網＋上の手すり）
  const fences = world.boxes.filter(b => b.kind === 'fence');
  addSplit(fences, (b) => gOf(b.y0, b.x), UNIT, toon(0x9eb0bb, { transparent: true, opacity: 0.45, depthWrite: false }), (b, p, s) => { p.set(b.x, b.y0, b.z); s.set(b.w, b.h - b.y0, b.d); return false; });
  addSplit(fences, (b) => gOf(b.y0, b.x), UNIT, toon(0x78909c), (b, p, s) => { p.set(b.x, b.h - 0.08, b.z); s.set(b.w + 0.06, 0.08, b.d + 0.06); return false; }, true);
  // ステージ・給水塔
  for (const b of world.boxes.filter(b => b.kind === 'stage' || b.kind === 'tank')) {
    const m = new THREE.Mesh(b.kind === 'tank' ? new THREE.CylinderGeometry(b.w / 2, b.w / 2, b.h - b.y0, 16) : new THREE.BoxGeometry(b.w, b.h - b.y0, b.d), toon(b.c));
    m.position.set(b.x, (b.y0 + b.h) / 2, b.z); m.castShadow = m.receiveShadow = true; groups[gOf(b.y0, b.x)].add(m);
    if (b.kind === 'tank') { const leg = new THREE.Mesh(new THREE.CylinderGeometry(b.w / 2 + 0.1, b.w / 2 + 0.1, 0.25, 16), toon(0x90a4ae)); leg.position.set(b.x, b.h, b.z); groups[3].add(leg); const lb = labelSprite('給水塔', '#fff', 'rgba(60,80,90,0.8)', 32); lb.scale.set(lb.userData.aspect * 0.7, 0.7, 1); lb.position.set(b.x, b.h + 1, b.z); groups[3].add(lb); }
    else { const st = new THREE.Mesh(bx(b.w + 0.1, 0.12, b.d + 0.1), toon(0xc8a27a)); st.position.set(b.x, b.h, b.z); groups[0].add(st); }
  }
  // 家具：形ごとに作り分ける
  const fur = world.boxes.filter(b => b.kind === 'fur');
  const fk = (b) => gOf(b.y0, b.x);
  const plain = fur.filter(b => !['desk', 'pc', 'chair', 'shelf', 'bed', 'piano', 'locker'].includes(b.f));
  addSplit(plain, fk, UNIT, toon(0xffffff), (b, p, s, e, c) => { p.set(b.x, b.y0, b.z); s.set(b.w, b.h - b.y0, b.d); c.setHex(b.c); }, true);
  // 天板（机・台の上に少し明るい板）
  addSplit(plain.filter(b => ['table', 'lab', 'counter', 'officedesk', 'teacher', 'console'].includes(b.f)), fk, UNIT, toon(0xffffff), (b, p, s, e, c) => { p.set(b.x, b.h, b.z); s.set(b.w + 0.08, 0.06, b.d + 0.08); c.setHex(b.f === 'lab' ? 0x263238 : b.f === 'console' ? 0x546e7a : 0xf2e3c9); });
  // 生徒の机＋いす
  const deskGeo = merge([bx(0.75, 0.05, 0.6, 0, 0.72, 0), ...[[-0.33, -0.25], [0.33, -0.25], [-0.33, 0.25], [0.33, 0.25]].map(([x, z]) => bx(0.04, 0.7, 0.04, x, 0.35, z)), bx(0.7, 0.18, 0.04, 0, 0.6, 0.27)]);
  const chairGeo = merge([bx(0.42, 0.04, 0.4, 0, 0.44, 0), bx(0.42, 0.4, 0.04, 0.2, 0.68, 0).rotateY(Math.PI / 2), ...[[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]].map(([x, z]) => bx(0.03, 0.44, 0.03, x, 0.22, z))]);
  const desks = fur.filter(b => b.f === 'desk' || b.f === 'pc');
  addSplit(desks, fk, deskGeo, toon(0xffffff), (b, p, s, e, c) => { p.set(b.x, b.y0, b.z); e.set(0, Math.PI / 2, 0); c.setHex(b.f === 'pc' ? 0xeceff1 : 0xd7b48a); }, true);
  addSplit(desks, fk, chairGeo, toon(0xffffff), (b, p, s, e, c) => { p.set(b.x + 0.62, b.y0, b.z + ((b.x * 13) % 0.2)); e.set(0, Math.PI + ((b.x * 7 + b.z) % 0.3), 0); c.setHex(0x8d9ba3); }, true);
  addSplit(fur.filter(b => b.f === 'pc'), fk, merge([bx(0.08, 0.38, 0.5, 0, 0.98, 0), bx(0.2, 0.06, 0.2, 0.05, 0.78, 0), bx(0.25, 0.02, 0.45, -0.18, 0.76, 0)]), toon(0x37474f), (b, p) => { p.set(b.x - 0.15, b.y0, b.z); return false; }, true);
  addSplit(fur.filter(b => b.f === 'chair'), fk, chairGeo, toon(0xffffff), (b, p, s, e, c) => { p.set(b.x, b.y0, b.z); e.set(0, -Math.PI / 2, 0); c.setHex(b.c); }, true);
  // 本棚：本体＋色とりどりの本の段
  const shelves = fur.filter(b => b.f === 'shelf');
  addSplit(shelves, fk, UNIT, toon(0xffffff), (b, p, s, e, c) => { p.set(b.x, b.y0, b.z); s.set(b.w, b.h - b.y0, b.d); c.setHex(b.c); }, true);
  const books = []; for (const b of shelves) for (let r = 0; r < 4; r++) books.push({ b, r });
  const BC = [0xe53935, 0x1e88e5, 0x43a047, 0xfdd835, 0x8e24aa, 0xfb8c00];
  addSplit(books, (o) => fk(o.b), UNIT, toon(0xffffff), ({ b, r }, p, s, e, c) => { p.set(b.x, b.y0 + 0.2 + r * ((b.h - b.y0 - 0.3) / 4), b.z); s.set(b.w + 0.03, (b.h - b.y0) / 4 - 0.18, b.d + 0.03); c.setHex(BC[(r + Math.round(b.x)) % BC.length]); });
  // ロッカー（扉のすじ・取っ手）
  const lockers = fur.filter(b => b.f === 'locker');
  addSplit(lockers, fk, UNIT, toon(0xffffff), (b, p, s, e, c) => { p.set(b.x, b.y0, b.z); s.set(b.w, b.h - b.y0, b.d); c.setHex(b.c); }, true);
  addSplit(lockers, fk, UNIT, toon(0x455a64), (b, p, s) => { p.set(b.x, b.y0 + 1.35, b.z); s.set(b.w + 0.03, 0.04, b.d + 0.03); return false; });
  addSplit(lockers, fk, UNIT, toon(0x455a64), (b, p, s) => { p.set(b.x, b.y0 + 1.75, b.z); s.set(b.w + 0.03, 0.04, b.d + 0.03); return false; });
  // ベッド・ピアノ
  addSplit(fur.filter(b => b.f === 'bed'), fk, merge([bx(1.2, 0.35, 2.2, 0, 0.2, 0), bx(1.15, 0.18, 2.1, 0, 0.46, 0), bx(0.8, 0.14, 0.4, 0, 0.6, -0.8)]), toon(0xf5f7f8), (b, p) => { p.set(b.x, b.y0, b.z); return false; }, true);
  addSplit(fur.filter(b => b.f === 'bed'), fk, bx(1.18, 0.1, 1.2, 0, 0.6, 0.35), toon(0x90caf9), (b, p) => { p.set(b.x, b.y0, b.z); return false; });
  for (const b of fur.filter(b => b.f === 'piano')) {
    const g = new THREE.Group(); g.position.set(b.x, b.y0, b.z);
    g.add(new THREE.Mesh(bx(2.2, 0.35, 1.6, 0, 0.9, 0), toon(0x1a1a1a)), new THREE.Mesh(bx(0.15, 0.85, 0.15, -0.9, 0.42, -0.6), toon(0x1a1a1a)), new THREE.Mesh(bx(0.15, 0.85, 0.15, 0.9, 0.42, -0.6), toon(0x1a1a1a)), new THREE.Mesh(bx(0.15, 0.85, 0.15, 0, 0.42, 0.6), toon(0x1a1a1a)));
    g.add(new THREE.Mesh(bx(1.6, 0.05, 0.25, 0, 0.92, 0.9), toon(0xffffff)), new THREE.Mesh(bx(2.0, 0.6, 1.4, 0, 1.35, -0.2).rotateX(-0.5), toon(0x111111)));
    g.traverse(o => { o.castShadow = true; }); groups[fk(b)].add(g);
  }

  // ---------------- 飾り ----------------
  // 窓（外壁の内と外にガラス）
  const wins = dec('window').map(d => ({ ...d, wz: Math.sign(d.z) * (d.gym ? 16 : 19), gy: d.gym ? d.y : d.y + 1.0, k: gOf(d.y, d.x) }));
  addSplit(wins, (d) => d.k, UNIT, toon(0x9fd4f0, { emissive: 0x2a5a78, emissiveIntensity: 0.35 }), (d, p, s) => { p.set(d.x, d.gy, d.wz); s.set(2.6, d.gym ? 2.2 : 1.7, 0.36); return false; });
  addSplit(wins, (d) => d.k, merge([bx(2.8, 0.1, 0.42, 0, 0, 0), bx(2.8, 0.1, 0.42, 0, 1.75, 0), bx(0.1, 1.8, 0.42, -1.35, 0.88, 0), bx(0.1, 1.8, 0.42, 1.35, 0.88, 0), bx(0.06, 1.8, 0.4, 0, 0.88, 0)]), toon(0xf5f5f5), (d, p, s) => { p.set(d.x, d.gy - 0.02, d.wz); if (d.gym) s.set(1, 1.25, 1); return false; });
  // カーテン（窓の横）
  addSplit(wins.filter((d, i) => !d.gym && i % 3 === 0), (d) => d.k, bx(0.5, 2.0, 0.08), toon(0xfff3c4), (d, p) => { p.set(d.x - 1.6, d.y + 1.6, d.wz - Math.sign(d.wz) * 0.3); return false; });
  // ドアの枠と引き戸
  const doors = dec('doorframe').map(d => ({ ...d, k: gOf(d.y, d.x) }));
  addSplit(doors, (d) => d.k, UNIT, toon(0x8d6e63), (d, p, s, e) => { p.set(d.x, d.y + 2.4, d.z); s.set(d.ax === 'x' ? d.w + 0.2 : 0.42, 0.12, d.ax === 'x' ? 0.42 : d.w + 0.2); return false; });
  addSplit(doors, (d) => d.k, merge([bx(0.08, 2.4, 0.42, -0.5, 1.2, 0), bx(0.08, 2.4, 0.42, 0.5, 1.2, 0)]), toon(0x8d6e63), (d, p, s, e) => { p.set(d.x, d.y, d.z); s.set(d.w, 1, 1); if (d.ax === 'z') e.set(0, Math.PI / 2, 0); return false; });
  // 引き戸（開いた状態で、ドアの横の壁の前に）
  const slideGeo = merge([bx(1.0, 2.3, 0.06, 0, 1.15, 0), bx(0.5, 0.6, 0.07, 0, 1.6, 0)]);
  addSplit(doors.filter(d => d.ax === 'x' && d.w < 2.5), (d) => d.k, slideGeo, toon(0xffffff), (d, p, s, e, c) => { p.set(d.x + d.w * 0.55, d.y, d.z + (d.z < 0 ? 0.22 : -0.22)); s.set(d.w * 0.95, 1, 1); c.setHex(0xc49a6c); });
  // 教室の名札（ドアの上）
  const classNo = [0, 0, 0];
  for (const r of world.rooms) {
    if (r.name === 'トイレ' && r.k === undefined) continue;
    let name = r.name;
    if (r.type === 'class') { classNo[r.k]++; name = `${r.k}年${classNo[r.k]}組`; }
    if (r.type === 'library2') continue;
    if (r.name === 'トイレ') { if (r.x0 > 0) continue; name = 'トイレ'; }
    const s = labelSprite(name, '#263238', 'rgba(255,255,255,0.95)', 30);
    s.scale.set(s.userData.aspect * 0.42, 0.42, 1);
    const side = r.z1 <= -2.9 ? -1 : 1;
    s.position.set(r.name === 'トイレ' ? -42 : r.x0 + 2.7, r.k * FH + 2.95, side * 3.35);
    groups[r.k].add(s);
  }
  // 黒板（緑の板＋チョーク置き＋白い文字の線）
  const bbs = dec('blackboard').map(d => ({ ...d, k: gOf(d.y, d.x) }));
  addSplit(bbs, (d) => d.k, merge([bx(0.08, 1.3, 6, 0, 1.75, 0)]), toon(0x2e5d3a), (d, p) => { p.set(d.x, d.y, d.z); return false; });
  addSplit(bbs, (d) => d.k, merge([bx(0.12, 0.08, 6.3, 0.02, 1.07, 0), bx(0.12, 0.08, 6.3, 0.02, 2.43, 0), bx(0.25, 0.05, 6, 0.1, 1.08, 0)]), toon(0xa1887f), (d, p) => { p.set(d.x, d.y, d.z); return false; });
  addSplit(bbs, (d) => d.k, merge([bx(0.01, 0.05, 2.2, 0.05, 2.1, -1.2), bx(0.01, 0.05, 1.6, 0.05, 1.85, -1.5), bx(0.01, 0.05, 2.6, 0.05, 1.6, 0.9), bx(0.01, 0.3, 0.3, 0.05, 2.1, 1.8)]), toon(0xf5f5f5), (d, p) => { p.set(d.x, d.y, d.z); return false; });
  // 掲示板（廊下）
  const boards = dec('board').map(d => ({ ...d, k: gOf(d.y, d.x) }));
  addSplit(boards, (d) => d.k, bx(3.6, 1.2, 0.05, 0, 1.7, 0), toon(0xc8a06a), (d, p) => { p.set(d.x, d.y, d.z); return false; });
  const papers = []; for (const b of boards) for (let i = 0; i < 5; i++) papers.push({ b, i });
  addSplit(papers, (o) => o.b.k, bx(0.5, 0.65, 0.02), toon(0xffffff), ({ b, i }, p, s, e, c) => { p.set(b.x - 1.4 + i * 0.7, b.y + 1.55 + (i % 2) * 0.12, b.z + (b.back ? -0.04 : 0.04)); e.set(0, 0, ((i * 37) % 7 - 3) * 0.03); c.setHex([0xffffff, 0xfff59d, 0xffccbc, 0xb3e5fc, 0xc8e6c9][i]); });
  // トイレ
  const toilets = dec('toilet').map(d => ({ ...d, k: gOf(d.y, d.x) }));
  addSplit(toilets, (d) => d.k, merge([new THREE.CylinderGeometry(0.22, 0.18, 0.42, 10).translate(0, 0.21, 0.1), bx(0.4, 0.5, 0.18, 0, 0.55, -0.22)]), toon(0xffffff), (d, p, s, e) => { p.set(d.x, d.y, d.z); e.set(0, d.ry, 0); return false; }, true);
  // 個室の扉（すこし開いている）
  addSplit(toilets, (d) => d.k, bx(0.05, 1.8, 1.0, 0, 1.0, 0.5), toon(0xf48fb1), (d, p, s, e) => { p.set(d.x + (d.x < 0 ? 1.2 : -1.2), d.y, d.z - 1.1); e.set(0, d.x < 0 ? -0.5 : 0.5, 0); return false; });
  // 骨格標本・石こう像・イーゼル・トロフィー
  for (const d of dec('skeleton')) { const g = new THREE.Group(); g.position.set(d.x, d.y, d.z); const W = toon(0xf5f1e6); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6).translate(0, 1.62, 0), W), new THREE.Mesh(bx(0.06, 0.7, 0.06, 0, 1.1, 0), W), new THREE.Mesh(bx(0.4, 0.06, 0.06, 0, 1.38, 0), W), new THREE.Mesh(bx(0.3, 0.3, 0.16, 0, 1.2, 0), W), new THREE.Mesh(bx(0.06, 0.75, 0.06, -0.1, 0.4, 0), W), new THREE.Mesh(bx(0.06, 0.75, 0.06, 0.1, 0.4, 0), W), new THREE.Mesh(bx(0.5, 0.05, 0.5, 0, 0.02, 0), toon(0x5d4037))); groups[gOf(d.y)].add(g); }
  for (const d of dec('statue')) { const g = new THREE.Group(); g.position.set(d.x, d.y, d.z); g.add(new THREE.Mesh(bx(0.6, 1.1, 0.6, 0, 0.55, 0), toon(0x8d6e63)), new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8).translate(0, 1.55, 0), toon(0xfafafa)), new THREE.Mesh(bx(0.5, 0.35, 0.3, 0, 1.25, 0), toon(0xfafafa))); groups[gOf(d.y)].add(g); }
  addSplit(dec('easel').map(d => ({ ...d, k: gOf(d.y) })), (d) => d.k, merge([bx(0.05, 1.7, 0.05, -0.3, 0.85, 0).rotateZ(0.08), bx(0.05, 1.7, 0.05, 0.3, 0.85, 0).rotateZ(-0.08), bx(0.05, 1.5, 0.05, 0, 0.75, -0.4).rotateX(0.3), bx(0.8, 0.6, 0.04, 0, 1.3, 0.04)]), toon(0xd7b48a), (d, p, s, e) => { p.set(d.x, d.y, d.z); e.set(0, -Math.PI / 2, 0); return false; }, true);
  for (const d of dec('trophy')) { const g = new THREE.Group(); g.position.set(d.x, d.y, d.z); g.add(new THREE.Mesh(bx(0.5, 1.4, 2.0, 0, 0.7, 0), toon(0x6d4c41))); for (let i = 0; i < 3; i++) g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.06, 0.35, 8).translate(0, 1.6, -0.6 + i * 0.6), toon(0xffc107, { emissive: 0x553300 }))); groups[gOf(d.y)].add(g); }
  // 保健室のカーテン
  addSplit(dec('curtainbed').map(d => ({ ...d, k: gOf(d.y) })), (d) => d.k, merge([bx(0.04, 1.9, 2.4, -0.9, 1.0, 0), bx(0.04, 1.9, 2.4, 0.9, 1.0, 0), bx(1.9, 0.04, 0.04, 0, 1.98, -1.2), bx(1.9, 0.04, 0.04, 0, 1.98, 1.2)]), toon(0xc8e6c9), (d, p) => { p.set(d.x - 2, d.y, d.z); return false; });
  // 昇降口のガラス戸・自転車置き場
  for (const d of dec('glassdoor')) { const g = new THREE.Group(); g.position.set(d.x, d.y, d.z); g.add(new THREE.Mesh(bx(6, 2.5, 0.36, 0, 1.25, 0), toon(0xa7dcf5, { emissive: 0x2a5a78, emissiveIntensity: 0.3 })), new THREE.Mesh(merge([bx(6.2, 0.12, 0.42, 0, 2.5, 0), bx(0.1, 2.5, 0.42, 0, 1.25, 0), bx(0.1, 2.5, 0.42, -3, 1.25, 0), bx(0.1, 2.5, 0.42, 3, 1.25, 0)]), toon(0x90a4ae))); const s = labelSprite('昇降口', '#fff', 'rgba(38,50,56,0.85)', 30); s.scale.set(s.userData.aspect * 0.5, 0.5, 1); s.position.set(0, 3.0, -0.5); g.add(s); groups[0].add(g); }
  // バスケットゴール・体育館の床と線・幕・屋根
  for (const d of dec('hoop')) { const g = new THREE.Group(); g.position.set(d.x, 0, d.z); g.rotation.y = d.ry; g.add(new THREE.Mesh(bx(1.8, 1.05, 0.06, 0, 3.4, 0), toon(0xffffff)), new THREE.Mesh(bx(0.6, 0.45, 0.07, 0, 3.2, 0), toon(0xe53935)), new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.025, 6, 16).rotateX(Math.PI / 2).translate(0, 3.05, 0.3), toon(0xff6d00)), new THREE.Mesh(bx(0.12, 0.12, 0.9, 0, 3.4, -0.45), toon(0x90a4ae))); groups[0].add(g); }
  for (const d of dec('gymfloor')) {
    const w = d.x1 - d.x0, dd = d.z1 - d.z0, cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, dd).rotateX(-Math.PI / 2), toon(0xe2b878)); f.position.set(cx, 0.01, cz); f.receiveShadow = true; groups[0].add(f);
    const L = toon(0xffffff), Y = toon(0xffd54f);
    const lines = new THREE.Mesh(merge([bx(26, 0.01, 0.1, 0, 0, -9), bx(26, 0.01, 0.1, 0, 0, 9), bx(0.1, 0.01, 18, -13, 0, 0), bx(0.1, 0.01, 18, 13, 0, 0), bx(0.1, 0.01, 18, 0, 0, 0)]), L); lines.position.set(cx - 4, 0.02, cz); groups[0].add(lines);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.42, 32).rotateX(-Math.PI / 2), L); ring.position.set(cx - 4, 0.025, cz); groups[0].add(ring);
    const vb = new THREE.Mesh(merge([bx(28, 0.01, 0.08, 0, 0, -11), bx(28, 0.01, 0.08, 0, 0, 11)]), Y); vb.position.set(cx - 4, 0.021, cz); groups[0].add(vb);
    const s = labelSprite('体育館', '#fff', 'rgba(38,50,56,0.85)', 30); s.scale.set(s.userData.aspect * 0.5, 0.5, 1); s.position.set(d.x0 + 1.2, 3.0, 0); groups[0].add(s);
  }
  for (const d of dec('curtain')) { const c = new THREE.Mesh(bx(0.2, GH - 1.6, 22, 0, (GH - 1.6) / 2, 0), toon(0xb71c1c)); c.position.set(d.x, d.y, d.z); groups[0].add(c); const v = new THREE.Mesh(bx(0.3, 1.2, 22.4, -0.1, GH - 2.2, 0), toon(0x8e0000)); v.position.set(d.x, d.y, d.z); groups[0].add(v); }
  let gymRoof = null;
  for (const d of dec('gymroof')) {
    const w = d.x1 - d.x0 + 1, dd = d.z1 - d.z0 + 1;
    gymRoof = new THREE.Group();
    const r1 = new THREE.Mesh(bx(w, 0.3, dd / 2 + 0.6), toon(0x5c7a99)); r1.position.set((d.x0 + d.x1) / 2, d.y + 1.0, d.z0 + dd / 4 - 0.3); r1.rotation.x = 0.22;
    const r2 = r1.clone(); r2.position.z = d.z1 - dd / 4 + 0.3; r2.rotation.x = -0.22;
    const gab = new THREE.Mesh(bx(w, 0.2, dd), toon(0xeedfc6)); gab.position.set((d.x0 + d.x1) / 2, d.y, (d.z0 + d.z1) / 2);
    gymRoof.add(r1, r2, gab); gymRoof.traverse(o => { o.castShadow = true; });
    scene.add(gymRoof);
  }
  // 倉庫の屋根の上の荷物・ベンチ・自転車置き場
  addSplit(dec('bench').map(d => ({ ...d, k: gOf(d.y) })), (d) => d.k, merge([bx(2.4, 0.08, 0.5, 0, 0.45, 0), bx(2.4, 0.4, 0.06, 0, 0.75, 0.25), bx(0.08, 0.45, 0.45, -1.0, 0.22, 0), bx(0.08, 0.45, 0.45, 1.0, 0.22, 0)]), toon(0x8d6e63), (d, p) => { p.set(d.x, d.y, d.z); return false; }, true);
  addSplit(dec('bikerack').map(d => ({ ...d, k: gOf(d.y || 0) })), (d) => d.k, merge([0, 1, 2, 3, 4].map(i => new THREE.TorusGeometry(0.35, 0.03, 4, 10, Math.PI).translate(-2 + i, 0, 0))), toon(0x90a4ae), (d, p) => { p.set(d.x, (d.y || 0) + 0.05, d.z); return false; });

  // ---------------- はしご・トランポリン ----------------
  const ladMat = toon(0xffb300);
  for (const l of world.ladders) {
    const H = l.top - (l.base || 0);
    const parts = [bx(0.07, H + 0.9, 0.07, -0.28, (H + 0.9) / 2, 0), bx(0.07, H + 0.9, 0.07, 0.28, (H + 0.9) / 2, 0)];
    for (let y = 0.3; y < H + 0.6; y += 0.35) parts.push(bx(0.56, 0.05, 0.05, 0, y, 0));
    const m = new THREE.Mesh(merge(parts), ladMat); m.position.set(l.x, l.base || 0, l.z); m.rotation.y = l.ry; m.castShadow = true;
    groups[gOf(l.base || 0, l.x)].add(m);
  }
  const tramps = world.tramps.map(t => ({ ...t, k: gOf(t.y || 0, t.x) }));
  addSplit(tramps, (t) => t.k, new THREE.TorusGeometry(1.5, 0.12, 6, 20).rotateX(Math.PI / 2).translate(0, 0.55, 0), toon(0x1e88e5), (t, p) => { p.set(t.x, t.y || 0, t.z); return false; }, true);
  addSplit(tramps, (t) => t.k, new THREE.CircleGeometry(1.45, 20).rotateX(-Math.PI / 2).translate(0, 0.52, 0), toon(0x263238), (t, p) => { p.set(t.x, t.y || 0, t.z); return false; });
  addSplit(tramps, (t) => t.k, merge([0, 1, 2, 3, 4, 5].map(i => bx(0.08, 0.55, 0.08, Math.cos(i * 1.047) * 1.4, 0.27, Math.sin(i * 1.047) * 1.4))), toon(0x90a4ae), (t, p) => { p.set(t.x, t.y || 0, t.z); return false; });

  // ---------------- 木箱（階ごとのまとまり。壊れたら消す） ----------------
  const crateGeo = merge([bx(1, 1, 1, 0, 0.5, 0), bx(1.04, 0.12, 1.04, 0, 0.1, 0), bx(1.04, 0.12, 1.04, 0, 0.9, 0), bx(0.12, 1.0, 1.04, -0.46, 0.5, 0), bx(0.12, 1.0, 1.04, 0.46, 0.5, 0)]);
  const crateOn = new Uint8Array(world.crates.length).fill(1);
  const crateRef = [];   // id -> [mesh, index]
  split(world.crates, (c) => gOf(c.y || 0, c.x)).forEach((list, k) => {
    if (!list.length) return;
    const m = inst(crateGeo, toon(0xc58b4c), list, (c, p, s, e) => { p.set(c.x, c.y || 0, c.z); e.set(0, (c.id * 1.3) % 3, 0); return false; }, true);
    list.forEach((c, i) => { crateRef[c.id] = [m, i]; });
    groups[k].add(m);
  });
  const zero = new THREE.Matrix4().makeScale(0, 0, 0), cm4 = new THREE.Matrix4(), cp = new THREE.Vector3(), cq = new THREE.Quaternion(), ce = new THREE.Euler(), cs = new THREE.Vector3(1, 1, 1);

  // ---------------- 表示の切りかえ ----------------
  let shownFloor = -1, gymInside = null;
  const cur = { night: 0 };
  return {
    scene,
    indoor: true,
    follow(x, z) {
      const q = 140 / 2048; x = Math.round(x / q) * q; z = Math.round(z / q) * q;
      sun.position.set(x + 40, 90, z + 30); sun.target.position.set(x, 0, z);
    },
    // 見ている場所（カメラの注目点）の階より上を消す
    viewAt(x, y, z) {
      const k = gOf(y, x);
      if (k !== shownFloor) { shownFloor = k; groups.forEach((g, i) => { g.visible = i <= k; }); }
      const inGym = x > 46 && y < GH - 1;
      if (gymRoof && inGym !== gymInside) { gymInside = inGym; gymRoof.visible = !inGym; }
      return k;
    },
    // 物（人・お金・乗り物）を描くか：消した階の上にあるものは描かない
    showsY(y) { return shownFloor < 0 || shownFloor >= 3 || y < (shownFloor + 1) * FH - 0.3; },
    mood(x, z, dt, camPos) {
      if (!this.smokeFog) { scene.fog.color.setHex(0xcfe9ff); scene.fog.near = 140; scene.fog.far = low ? 380 : 520; }
      return cur;
    },
    setInside() {},
    doors() {},
    setCrate(id, on) {
      const ref = crateRef[id]; if (!ref || crateOn[id] === (on ? 1 : 0)) return;
      crateOn[id] = on ? 1 : 0;
      const [m, i] = ref, c = world.crates[id];
      if (on) { cp.set(c.x, c.y || 0, c.z); ce.set(0, (c.id * 1.3) % 3, 0); cq.setFromEuler(ce); m.setMatrixAt(i, cm4.compose(cp, cq, cs)); }
      else m.setMatrixAt(i, zero);
      m.instanceMatrix.needsUpdate = true;
    },
    crateOn,
    night() { return 0; },
    resetCrates() { for (let i = 0; i < world.crates.length; i++) this.setCrate(i, true); },
  };
}
