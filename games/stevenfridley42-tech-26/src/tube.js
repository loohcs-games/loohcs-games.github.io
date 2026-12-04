// 曲がるチューブ（タコの足・ウツボの体）
import { THREE, V3 } from './core.js';

const _t = new V3(), _n = new V3(), _b = new V3(), _p = new V3();
export class Tube {
  constructor(n, m, mat, colorFn) {
    this.n = n; this.m = m;
    this.pts = Array.from({ length: n }, () => new V3());
    this.N = Array.from({ length: n }, () => new V3());  // 各点の「上」向き
    this.B = Array.from({ length: n }, () => new V3());  // 各点の「横」向き
    this.T = Array.from({ length: n }, () => new V3());  // 各点の進む向き
    this.radii = new Float32Array(n);
    this.pos = new Float32Array(n * m * 3 + 6);
    this.nor = new Float32Array(n * m * 3 + 6);
    const col = new Float32Array(n * m * 3 + 6);
    const skin = new Float32Array(n * m * 2 + 4);
    const idx = [];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) {
      const a = i * m + j, b = i * m + (j + 1) % m, c = (i + 1) * m + j, d = (i + 1) * m + (j + 1) % m;
      idx.push(a, b, c, b, d, c);
    }
    const tip = n * m;
    for (let j = 0; j < m; j++) idx.push((n - 1) * m + j, (n - 1) * m + (j + 1) % m, tip);
    const root = n * m + 1; // 付け根側のふた（中が見えないように）
    for (let j = 0; j < m; j++) idx.push((j + 1) % m, j, root);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const c = colorFn(i / (n - 1), j / m, i);
      col.set([c.r, c.g, c.b], (i * m + j) * 3);
      skin.set([i / (n - 1), j / m], (i * m + j) * 2);
    }
    const lc = colorFn(1, 0, n - 1); col.set([lc.r, lc.g, lc.b], tip * 3); skin.set([1, 0], tip * 2);
    const rc = colorFn(0, 0, 0); col.set([rc.r, rc.g, rc.b], (n * m + 1) * 3); skin.set([0, 0], (n * m + 1) * 2);
    const g = new THREE.BufferGeometry();
    g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSkin', new THREE.BufferAttribute(skin, 2));
    this.geo = g;
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
  }
  update(up) {
    const { n, m, pts, radii, pos, nor } = this;
    _t.subVectors(pts[1], pts[0]).normalize();
    _n.copy(up).addScaledVector(_t, -up.dot(_t));
    if (_n.lengthSq() < 1e-6) _n.set(1, 0, 0);
    _n.normalize();
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      if (i < n - 1) _t.subVectors(pts[i + 1], p); else _t.subVectors(p, pts[i - 1]);
      if (_t.lengthSq() < 1e-10) _t.copy(this.T[Math.max(0, i - 1)]);
      _t.normalize();
      if (this.project) {
        // 「上」をいつも up に合わせる（足の吸盤が必ず下を向くように）
        _p.copy(up).addScaledVector(_t, -up.dot(_t));
        if (_p.lengthSq() > 0.04) _n.lerp(_p.normalize(), i === 0 ? 1 : 0.5);
      }
      _n.addScaledVector(_t, -_n.dot(_t));
      if (_n.lengthSq() < 1e-8) _n.copy(this.N[Math.max(0, i - 1)]);
      _n.normalize();
      _b.crossVectors(_t, _n);
      this.T[i].copy(_t); this.N[i].copy(_n); this.B[i].copy(_b);
      const r = radii[i];
      for (let j = 0; j < m; j++) {
        const a = (j / m) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const nx = _n.x * ca + _b.x * sa, ny = _n.y * ca + _b.y * sa, nz = _n.z * ca + _b.z * sa;
        const k = (i * m + j) * 3;
        pos[k] = p.x + nx * r; pos[k + 1] = p.y + ny * r; pos[k + 2] = p.z + nz * r;
        nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz;
      }
    }
    const k = n * m * 3, last = pts[n - 1];
    pos[k] = last.x + _t.x * radii[n - 1]; pos[k + 1] = last.y + _t.y * radii[n - 1]; pos[k + 2] = last.z + _t.z * radii[n - 1];
    nor[k] = _t.x; nor[k + 1] = _t.y; nor[k + 2] = _t.z;
    const k0 = k + 3, t0 = this.T[0], p0 = pts[0];
    pos[k0] = p0.x - t0.x * radii[0] * 0.5; pos[k0 + 1] = p0.y - t0.y * radii[0] * 0.5; pos[k0 + 2] = p0.z - t0.z * radii[0] * 0.5;
    nor[k0] = -t0.x; nor[k0 + 1] = -t0.y; nor[k0 + 2] = -t0.z;
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.normal.needsUpdate = true;
  }
}
