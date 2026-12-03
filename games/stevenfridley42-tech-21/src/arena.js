// 国技館風の会場・土俵・照明
import * as THREE from 'three';
import { R } from './bout.js';
import * as TX from './textures.js';

export const TOP = 0.6; // 土俵の高さ

export function buildArena(scene) {
  const root = new THREE.Group();
  scene.add(root);

  // ── 土俵 ──
  const clay = TX.clayTextures(1024);
  const clayMat = new THREE.MeshStandardMaterial({ map: clay.map, normalMap: clay.normalMap, normalScale: new THREE.Vector2(0.9, 0.9), roughnessMap: clay.roughnessMap, roughness: 1, color: 0xffffff });
  const sideClay = TX.clayTextures(256);
  sideClay.map.repeat.set(6, 1); sideClay.normalMap.repeat.set(6, 1);
  const sideMat = new THREE.MeshStandardMaterial({ map: sideClay.map, normalMap: sideClay.normalMap, roughness: 0.95, color: 0xd8d0c8 });

  // 台形の盛り土 (四角錐台)
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(6.7 / Math.SQRT2, 7.6 / Math.SQRT2, TOP, 4, 1, false, Math.PI / 4), sideMat);
  mound.position.y = TOP / 2;
  mound.receiveShadow = true; mound.castShadow = true;
  root.add(mound);
  // 天面 (土)
  const top = new THREE.Mesh(new THREE.PlaneGeometry(6.7, 6.7), clayMat);
  top.rotation.x = -Math.PI / 2; top.position.y = TOP + 0.001; top.receiveShadow = true;
  clay.map.repeat.set(1, 1);
  root.add(top);
  // 蛇の目の砂
  const sand = new THREE.Mesh(new THREE.RingGeometry(R + 0.2, R + 0.48, 96), new THREE.MeshStandardMaterial({ map: TX.sandTexture(), roughness: 1 }));
  sand.rotation.x = -Math.PI / 2; sand.position.y = TOP + 0.004; sand.receiveShadow = true;
  root.add(sand);

  // 俵
  const straw = TX.strawTextures();
  const strawMat = new THREE.MeshStandardMaterial({ map: straw.map, normalMap: straw.normalMap, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.92 });
  const tawara = (curve, segs) => {
    const g = new THREE.TubeGeometry(curve, segs, 0.085, 14, false);
    const m = new THREE.Mesh(g, strawMat);
    m.scale.y = 1; m.castShadow = m.receiveShadow = true;
    root.add(m);
    return m;
  };
  // 勝負俵: 20 俵 (東西南北の徳俵は外へずらす)
  const n = 20, rr = R + 0.09;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2 + 0.008, a1 = ((i + 1) / n) * Math.PI * 2 - 0.008;
    const toku = i % 5 === 0;
    const rad = toku ? rr + 0.1 : rr;
    const pts = [];
    for (let k = 0; k <= 8; k++) { const a = a0 + (a1 - a0) * (k / 8); pts.push(new THREE.Vector3(Math.cos(a) * rad, TOP + 0.05, Math.sin(a) * rad)); }
    tawara(new THREE.CatmullRomCurve3(pts), 16);
  }
  // 角俵
  const h = 3.25;
  for (let s = 0; s < 4; s++) {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s * Math.PI / 2);
    const p0 = new THREE.Vector3(-h, TOP + 0.05, h).applyQuaternion(q), p1 = new THREE.Vector3(h, TOP + 0.05, h).applyQuaternion(q);
    tawara(new THREE.LineCurve3(p0, p1), 8);
  }
  // 仕切り線
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.6 });
  for (const x of [-0.35, 0.35]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.004, 0.9), lineMat);
    l.position.set(x, TOP + 0.003, 0); l.receiveShadow = true;
    root.add(l);
  }
  // 水桶 (力水)
  const woodMap = TX.woodTexture();
  const bucketMat = new THREE.MeshStandardMaterial({ map: woodMap, roughness: 0.5 });
  for (const s of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.42, 24), bucketMat);
    b.position.set(s * 3.55, TOP + 0.21, -3.55 * 0.2 + 2.9); b.castShadow = true;
    root.add(b);
  }

  buildRoof(root, woodMap);
  buildHall(root, woodMap);
  const lights = buildLights(scene);
  return { root, lights };
}

function buildRoof(root, woodMap) {
  const y = 7.4;
  const g = new THREE.Group(); root.add(g);
  const dark = new THREE.MeshStandardMaterial({ map: woodMap, color: 0x8a6a55, roughness: 0.55 });
  const copper = new THREE.MeshStandardMaterial({ color: 0x3f5a4c, roughness: 0.45, metalness: 0.6 });
  // 枠
  const frame = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.28, 8.6), dark);
  frame.position.y = y; g.add(frame);
  // 神明造りの屋根 (切妻)
  const shape = new THREE.Shape();
  shape.moveTo(-4.9, 0); shape.lineTo(0, 2.0); shape.lineTo(4.9, 0); shape.lineTo(4.6, -0.12); shape.lineTo(0, 1.78); shape.lineTo(-4.6, -0.12);
  const roofGeo = new THREE.ExtrudeGeometry(shape, { depth: 9.4, bevelEnabled: false });
  roofGeo.translate(0, 0, -4.7);
  const roof = new THREE.Mesh(roofGeo, copper); roof.position.y = y + 0.9; g.add(roof);
  const gable = new THREE.Shape(); gable.moveTo(-4.4, 0); gable.lineTo(0, 1.75); gable.lineTo(4.4, 0);
  const gableGeo = new THREE.ShapeGeometry(gable);
  for (const z of [-4.3, 4.3]) { const m = new THREE.Mesh(gableGeo, dark); m.position.set(0, y + 0.9, z); g.add(m); }
  const body = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.9, 8.2), dark); body.position.y = y + 0.45; g.add(body);
  // 鰹木・千木
  for (let i = -2; i <= 2; i++) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 12), dark); k.rotation.x = Math.PI / 2; k.rotation.z = Math.PI / 2; k.position.set(0, y + 2.95, i * 1.6); g.add(k); }

  // 水引幕 (紫のひだ)
  const maku = new THREE.MeshStandardMaterial({ color: 0x3b1450, roughness: 0.55, side: THREE.DoubleSide });
  for (let s = 0; s < 4; s++) {
    const geo = new THREE.PlaneGeometry(8.6, 0.8, 120, 4);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), yy = p.getY(i);
      p.setZ(i, Math.sin(x * 9) * 0.04 * (0.5 - yy));
      p.setY(i, yy - Math.cos(x * 0.73) * 0.0 - (1 - Math.cos(((x % 2.15) / 2.15) * Math.PI * 2)) * 0.05 * (0.4 - yy));
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, maku);
    m.position.set(0, y - 0.48, 4.31);
    const piv = new THREE.Group(); piv.rotation.y = s * Math.PI / 2; piv.add(m); g.add(piv);
  }
  // 四房 (青・赤・白・黒)
  const cols = [0x1d5a44, 0x9b1b16, 0xece9e0, 0x111111];
  const corners = [[4.25, 4.25], [4.25, -4.25], [-4.25, -4.25], [-4.25, 4.25]];
  corners.forEach(([x, z], i) => {
    const m = new THREE.MeshStandardMaterial({ color: cols[i], roughness: 0.75 });
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), m); knot.position.set(x, y - 0.55, z);
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.26, 1.1, 24, 8, true), m); tassel.position.set(x, y - 1.2, z);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), m); cord.position.set(x, y - 0.3, z);
    g.add(knot, tassel, cord);
  });
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
}

function buildHall(root, woodMap) {
  // 床
  const floorMat = new THREE.MeshStandardMaterial({ map: woodMap, color: 0x6b5446, roughness: 0.5 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  woodMap.repeat.set(4, 4);
  root.add(floor);

  // 溜席の座布団・枡席・観客 (インスタンス描画)
  const people = [], heads = [], cushions = [];
  const dummy = new THREE.Object3D();
  const rnd = (() => { let a = 42; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; })();
  const tierMat = new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 0.7 });
  for (let side = 0; side < 4; side++) {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), side * Math.PI / 2);
    for (let row = 0; row < 12; row++) {
      const dist = 5.6 + row * 1.15, y = row < 2 ? 0 : (row - 1) * 0.42;
      if (row >= 2) {
        const tier = new THREE.Mesh(new THREE.BoxGeometry(dist * 2 + 2, 0.4, 1.15), tierMat);
        tier.position.copy(new THREE.Vector3(0, y - 0.2, dist).applyQuaternion(q)); tier.quaternion.copy(q); tier.receiveShadow = true;
        root.add(tier);
      }
      const n = Math.round((dist * 2) / 0.62);
      for (let k = 0; k < n; k++) {
        if (rnd() < 0.08) continue;
        const x = -dist + 0.3 + k * 0.62 + (rnd() - 0.5) * 0.1;
        const p = new THREE.Vector3(x, y, dist + (rnd() - 0.5) * 0.15).applyQuaternion(q);
        if (Math.abs(p.x) < 4 && Math.abs(p.z) < 4) continue;
        cushions.push([p.clone(), q]);
        const sc = 0.85 + rnd() * 0.3;
        people.push([p.clone().add(new THREE.Vector3(0, 0.42 * sc, 0)), q, sc, rnd()]);
        heads.push([p.clone().add(new THREE.Vector3(0, 0.88 * sc, 0)), sc, rnd()]);
      }
    }
  }
  const pal = [0x141416, 0x221e1b, 0x2e2822, 0x181c26, 0x3a3532, 0x4a201c, 0x1c263a, 0x8a857c, 0x2e3a2c];
  const bodyGeo = new THREE.CapsuleGeometry(0.2, 0.42, 3, 7);
  const bodyMesh = new THREE.InstancedMesh(bodyGeo, new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.2 }), people.length);
  people.forEach(([p, q, sc, r], i) => {
    dummy.position.copy(p); dummy.quaternion.copy(q); dummy.scale.set(sc * 1.15, sc, sc * 0.85); dummy.updateMatrix();
    bodyMesh.setMatrixAt(i, dummy.matrix);
    bodyMesh.setColorAt(i, new THREE.Color(pal[Math.floor(r * pal.length)]));
  });
  const headMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.7 }), heads.length);
  heads.forEach(([p, sc, r], i) => {
    dummy.position.copy(p); dummy.quaternion.identity(); dummy.scale.set(sc, sc * 1.1, sc); dummy.updateMatrix();
    headMesh.setMatrixAt(i, dummy.matrix);
    headMesh.setColorAt(i, r < 0.75 ? new THREE.Color(0x1a1512) : new THREE.Color(0x5a5048)); // 髪
  });
  const cushionMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.07, 0.5), new THREE.MeshStandardMaterial({ color: 0x7a1d1a, roughness: 0.8 }), cushions.length);
  cushions.forEach(([p, q], i) => { dummy.position.copy(p).add(new THREE.Vector3(0, 0.035, 0)); dummy.quaternion.copy(q); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); cushionMesh.setMatrixAt(i, dummy.matrix); });
  root.add(bodyMesh, headMesh, cushionMesh);

  // 遠景の壁と垂れ幕
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 14, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0x120c09, roughness: 1, side: THREE.BackSide }));
  wall.position.y = 7; root.add(wall);
  const bannerCols = [0xd9c27a, 0xb7322a, 0x2b5a8a, 0xe8e2d4, 0x3f7a4a];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 4.2), new THREE.MeshStandardMaterial({ color: bannerCols[i % bannerCols.length], roughness: 0.8, side: THREE.DoubleSide }));
    m.position.set(Math.cos(a) * 25.5, 9, Math.sin(a) * 25.5);
    m.lookAt(0, 9, 0);
    root.add(m);
  }
}

function buildLights(scene) {
  const hemi = new THREE.HemisphereLight(0xfff1e0, 0x2a1e16, 0.35);
  scene.add(hemi);
  // 屋根の真上からの主照明 (影)
  const key = new THREE.SpotLight(0xfff2dd, 900, 40, Math.PI / 5.2, 0.55, 2);
  key.position.set(0.8, 15, -1.2);
  key.target.position.set(0, TOP, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0002;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 6;
  key.shadow.camera.near = 6; key.shadow.camera.far = 30;
  scene.add(key, key.target);
  // テレビ中継用の斜め照明 x4
  const fills = [];
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    const l = new THREE.SpotLight(0xffe9cf, 420, 40, Math.PI / 7, 0.7, 2);
    l.position.set(Math.cos(a) * 12, 11, Math.sin(a) * 12);
    l.target.position.set(0, TOP + 1, 0);
    scene.add(l, l.target);
    fills.push(l);
  }
  // 客席を照らすほの暗い光
  const hall = new THREE.PointLight(0xffd6a8, 50, 40, 2);
  hall.position.set(0, 12, 0);
  scene.add(hall);
  return { key, fills, hemi };
}
