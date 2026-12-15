// 学校マップ（3階建て＋屋上＋体育館）。サーバーとクライアントが同じ建物を作る。
// 座標：本校舎は x -46〜46・z -19〜19。中央に東西の廊下（z -3〜3）、北と南に教室。
// 両端に折り返し階段（踊り場つき）。東の端から体育館へつながる。
import { finishWorld, rng } from './world.js';

export const FH = 4.2;           // 1階ぶんの高さ
export const FLOORS = 3;         // 1〜3階（屋上は y = 3*FH）
const T = 0.3;                   // 壁の厚さ
const X0 = -46, X1 = 46, Z0 = -19, Z1 = 19;
const RW = 15.2;                 // 教室の幅
const RX = (i) => -38 + i * RW;  // i 番目の部屋の西の端
export const SCHOOL_BOUND = 100;

// 部屋割り（北側／南側、各階5部屋）
const ROOMS = {
  0: { n: ['kitchen', 'library', 'library2', 'science', 'staff'], s: ['nurse', 'locker', 'hall', 'store', 'principal'] },
  1: { n: ['class', 'class', 'class', 'class', 'class'], s: ['art', 'class', 'class', 'class', 'computer'] },
  2: { n: ['class', 'class', 'class', 'class', 'class'], s: ['music', 'class', 'broadcast', 'class', 'class'] },
};
export const ROOM_NAME = {
  kitchen: '家庭科室', library: '図書室', library2: '図書室', science: '理科室', staff: '職員室', nurse: '保健室', locker: '更衣室',
  hall: '昇降口', store: '購買', principal: '校長室', class: '教室', art: '美術室', computer: 'パソコン室', music: '音楽室', broadcast: '放送室',
};

export function buildSchool(seed = 4242, opts = {}) {
  const R = rng(seed);
  const boxes = [], circles = [], surfs = [], ladders = [], tramps = [], hides = [], crates = [], decor = [];
  const shops = [], warps = [], parked = [], rooms = [];
  const nav = [];                // 道順の点 {x,y,z}
  const links = [];              // つながり [a,b]
  let hideN = 0, crateN = 0;
  const pick = (a) => a[Math.floor(R() * a.length)];
  const fl = (y) => Math.max(0, Math.min(FLOORS, Math.floor((y + 0.01) / FH)));

  const box = (x, z, w, d, y0, h, c, kind, extra) => { const b = Object.assign({ x, z, w, d, y0, h, c, kind, fl: fl(y0) }, extra || {}); boxes.push(b); return b; };
  const wallX = (x0, x1, z, y0, y1, c = 0xfff8e7) => { if (x1 - x0 > 0.05) box((x0 + x1) / 2, z, x1 - x0, T, y0, y1, c, 'wall'); };
  const wallZ = (x, z0, z1, y0, y1, c = 0xfff8e7) => { if (z1 - z0 > 0.05) box(x, (z0 + z1) / 2, T, z1 - z0, y0, y1, c, 'wall'); };
  // ドアつきの壁（doors = [[a,b], ...] はドアの範囲）
  const wallXd = (x0, x1, z, k, doors, c) => {
    let a = x0; const y0 = k * FH, y1 = y0 + FH;
    for (const [d0, d1] of doors.sort((p, q) => p[0] - q[0])) { wallX(a, d0, z, y0, y1, c); wallX(d0, d1, z, y0 + 2.4, y1, c); decor.push({ kind: 'doorframe', x: (d0 + d1) / 2, z, y: y0, w: d1 - d0, ax: 'x' }); a = d1; }
    wallX(a, x1, z, y0, y1, c);
  };
  const wallZd = (x, z0, z1, k, doors, c) => {
    let a = z0; const y0 = k * FH, y1 = y0 + FH;
    for (const [d0, d1] of doors.sort((p, q) => p[0] - q[0])) { wallZ(x, a, d0, y0, y1, c); wallZ(x, d0, d1, y0 + 2.4, y1, c); decor.push({ kind: 'doorframe', x, z: (d0 + d1) / 2, y: y0, w: d1 - d0, ax: 'z' }); a = d1; }
    wallZ(x, a, z1, y0, y1, c);
  };
  const fur = (x, z, w, d, h, k, c, f, extra) => box(x, z, w, d, k * FH, k * FH + h, c, 'fur', Object.assign({ f }, extra || {}));
  const flat = (x0, z0, x1, z1, base, extra) => surfs.push(Object.assign({ kind: 'flat', x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, base, fl: fl(base) }, extra || {}));
  const hide = (x, z, y, ry, kind) => { hides.push({ id: hideN++, x, z, y, ry, kind }); };
  const crate = (x, z, y) => crates.push({ id: crateN++, x, z, y });
  const N = (x, y, z) => { nav.push({ x, y, z }); return nav.length - 1; };
  const L = (a, b) => links.push([a, b]);

  // ---------- 床（2階・3階・屋上）：階段の吹き抜けだけあける ----------
  // 吹き抜け：西 x -46〜-38・z 3〜16、東 x 38〜46・z 3〜16
  for (let k = 1; k <= FLOORS; k++) {
    const y = k * FH;
    flat(X0, Z0, X1, 3, y);                    // 北半分（廊下の南端まで）
    flat(-38, 3, 38, Z1, y);                   // 南の教室側
    flat(X0, 16, -38, Z1, y); flat(38, 16, X1, Z1, y);
    decor.push({ kind: 'slab', x0: X0, z0: Z0, x1: X1, z1: Z1, y, holes: [[-46, 3, -38, 16], [38, 3, 46, 16]], fl: k });
  }

  // ---------- 外壁（窓は飾り。外へは出られない） ----------
  for (let k = 0; k < FLOORS; k++) {
    const y0 = k * FH, y1 = y0 + FH;
    wallX(X0, X1, Z0, y0, y1, 0xf3ead8); wallX(X0, X1, Z1, y0, y1, 0xf3ead8);
    wallZ(X0, Z0, Z1, y0, y1, 0xf3ead8);
    if (k === 0) { wallZ(X1, Z0, -2, y0, y1, 0xf3ead8); wallZ(X1, 2, Z1, y0, y1, 0xf3ead8); wallZ(X1, -2, 2, y0 + 2.6, y1, 0xf3ead8); }
    else wallZ(X1, Z0, Z1, y0, y1, 0xf3ead8);
    for (let x = X0 + 4; x < X1 - 2; x += 4) { decor.push({ kind: 'window', x, z: Z0, y: y0, ax: 'x', out: -1 }, { kind: 'window', x, z: Z1, y: y0, ax: 'x', out: 1 }); }
  }
  // 屋上のフェンス
  const RY = FLOORS * FH;
  for (const [x0, x1, z] of [[X0, X1, Z0 + 0.2], [X0, X1, Z1 - 0.2]]) box((x0 + x1) / 2, z, x1 - x0, 0.15, RY, RY + 1.8, 0x9e9e9e, 'fence', { fl: FLOORS });
  for (const x of [X0 + 0.2, X1 - 0.2]) box(x, 0, 0.15, Z1 - Z0, RY, RY + 1.8, 0x9e9e9e, 'fence', { fl: FLOORS });
  // 吹き抜けのまわり（屋上）
  for (const sx of [-1, 1]) {
    const xa = sx * 46, xb = sx * 38;
    box((xa + xb) / 2, 16, 8, 0.15, RY, RY + 1.2, 0x9e9e9e, 'fence', { fl: FLOORS });
    box(xb, 9.5, 0.15, 13, RY, RY + 1.2, 0x9e9e9e, 'fence', { fl: FLOORS });
  }

  // ---------- 階段（折り返し・踊り場） ----------
  // 各階の階段ホール z -3〜3 → レーンA（外側）を +z へ上がって踊り場（z 12〜16）→ レーンB（内側）を -z へ上がって次の階
  for (const sx of [-1, 1]) {
    const xa = sx * 44, xb = sx * 40, xm = sx * 42;  // レーンA・レーンBの中心
    const mid = (k) => k * FH + FH / 2;
    const land = [];
    for (let k = 0; k <= FLOORS; k++) land.push(N(xm, k * FH, 0));
    for (let k = 0; k < FLOORS; k++) {
      surfs.push({ kind: 'ramp', stair: true, x: xa, z: 7.5, w: 4, d: 9, base: k * FH, rise: FH / 2, dir: '+z', fl: k });
      surfs.push({ kind: 'ramp', stair: true, x: xb, z: 7.5, w: 4, d: 9, base: mid(k), rise: FH / 2, dir: '-z', fl: k });
      flat(sx < 0 ? -46 : 38, 12, sx < 0 ? -38 : 46, 16, mid(k), { landing: true });
      decor.push({ kind: 'rail', x: xm, z: 7.5, y: k * FH, fl: k });
      box(xm, 7.5, 0.2, 9, k * FH, (k + 1) * FH, 0xd7ccc8, 'rail');
      const a0 = N(xa, k * FH, 3.6), a1 = N(xa, mid(k), 11.4), m = N(xm, mid(k), 14), b0 = N(xb, mid(k), 11.4), b1 = N(xb, (k + 1) * FH, 3.6);
      L(land[k], a0); L(a0, a1); L(a1, m); L(m, b0); L(b0, b1); L(b1, land[k + 1]);
    }
    // 吹き抜けの南の物置（隠れ場所つき）と北のトイレ
    for (let k = 0; k < FLOORS; k++) {
      const y0 = k * FH;
      const xc = sx * 42;
      // 物置（1階だけ。階段の下をくぐって入る）
      wallXd(Math.min(xa, xb) - 2, Math.max(xa, xb) + 2, 16, k, k === 0 ? [[xc - 1, xc + 1]] : [], 0xfff8e7);
      if (k === 0) {
        fur(xc + sx * 2.6, 17.6, 2.2, 2.0, 1.0, k, 0xa1887f, 'boxes');
        hide(xc - sx * 2.8, 18.2, y0, 0, 'locker'); fur(xc - sx * 2.8, 18.5, 0.9, 0.7, 2.0, k, 0x90a4ae, 'locker');
        const u0 = N(sx * 39.3, 0, 1.6), u1 = N(sx * 39.3, 0, 14), sn = N(xc, 0, 15.2), si = N(xc, 0, 17.5);
        L(land[0], u0); L(u0, u1); L(u1, sn); L(sn, si);
      }
      // トイレ（北）：x 38〜46・z -19〜-3。入口は階段ホール側
      wallXd(Math.min(xa, xb) - 2, Math.max(xa, xb) + 2, -3, k, [[xc - 1, xc + 1]], 0xe3f2fd);
      for (let s = 0; s < 3; s++) {
        const sz = -17 + s * 2.4;
        const sxx = sx * 44.6;
        wallX(sx < 0 ? -46 : 43.2, sx < 0 ? -43.2 : 46, sz + 1.2, y0, y0 + 2.2, 0xffcdd2);
        hide(sxx - sx * 0.2, sz, y0, sx < 0 ? Math.PI / 2 : -Math.PI / 2, 'stall');
        decor.push({ kind: 'toilet', x: sxx, z: sz, y: y0, ry: sx < 0 ? Math.PI / 2 : -Math.PI / 2 });
      }
      for (let s = 0; s < 3; s++) fur(sx * 39, -17 + s * 2.6, 0.8, 1.4, 0.9, k, 0xffffff, 'sink');
      const tn = N(xc, y0, -4.2), ti = N(xc, y0, -9); L(tn, ti); L(tn, land[k]);
      { let pv = ti; for (let s = 2; s >= 0; s--) { const q = N(sx * 42.2, y0, -17 + s * 2.4); L(pv, q); pv = q; } }
      rooms.push({ name: 'トイレ', x0: sx < 0 ? -46 : 38, x1: sx < 0 ? -38 : 46, z0: Z0, z1: -3, k });
      crate(xc, -12, y0);
    }
    // 屋上の階段室の入口
    const rl = land[FLOORS];
    const r2 = N(sx * 30, RY, 0); L(rl, r2);
  }

  // ---------- 廊下と教室 ----------
  for (let k = 0; k < FLOORS; k++) {
    const y0 = k * FH;
    // 廊下の道順：ドアのx位置と階段ホールをつなぐ
    const doorXs = [];
    for (const side of ['n', 's']) {
      const zW = side === 'n' ? -3 : 3, zIn = side === 'n' ? -4.3 : 4.3, zC = side === 'n' ? -11 : 11;
      const list = ROOMS[k][side];
      for (let i = 0; i < 5; i++) {
        const type = list[i], x0 = RX(i), x1 = x0 + RW, cx = (x0 + x1) / 2;
        // 部屋どうしの壁（図書室は2部屋つながり）
        if (i > 0 && !(type === 'library2')) wallZd(x0, side === 'n' ? Z0 : 3, side === 'n' ? -3 : Z1, k, [], 0xfff8e7);
        if (i > 0 && type === 'library2') { wallZ(x0, side === 'n' ? Z0 : 9, side === 'n' ? -9 : Z1, y0, y0 + FH); }
        if (i === 0) wallZ(x0, side === 'n' ? Z0 : 3, side === 'n' ? -3 : 16, y0, y0 + FH);
        if (i === 4) wallZ(x1, side === 'n' ? Z0 : 3, side === 'n' ? -3 : 16, y0, y0 + FH);
        const doors = type === 'hall' ? [] : [[x0 + 1.8, x0 + 3.6], [x1 - 3.6, x1 - 1.8]];
        if (type !== 'hall') wallXd(x0, x1, zW, k, doors, 0xfff8e7);
        rooms.push({ name: ROOM_NAME[type] + (type === 'class' ? '' : ''), type, x0, x1, z0: side === 'n' ? Z0 : 3, z1: side === 'n' ? -3 : Z1, k });
        const c = N(cx, y0, zC);
        // 部屋の中の格子（奥のロッカーまで行けるように）
        const zB = side === 'n' ? Z0 + 1.4 : Z1 - 1.4, g = [];
        for (const gx of [x0 + 1.4, cx, x1 - 1.4]) g.push([N(gx, y0, zC), N(gx, y0, zB)]);
        for (let a = 0; a < 3; a++) { L(g[a][0], g[a][1]); if (a < 2) { L(g[a][0], g[a + 1][0]); L(g[a][1], g[a + 1][1]); } L(c, g[a][0]); }
        if (type === 'hall') {
          const h1 = N(cx, y0, 4.5); L(h1, c); doorXs.push([cx, h1]); for (const gg of g) L(h1, gg[0]);
        } else {
          let prev = -1;
          for (const [d0, d1] of doors) {
            const dx = (d0 + d1) / 2;
            const out = N(dx, y0, side === 'n' ? -1.4 : 1.4), inn = N(dx, y0, zIn);
            L(out, inn); L(inn, c); doorXs.push([dx, out]);
            if (prev >= 0) L(prev, inn); prev = inn;
            for (const gg of g) L(inn, gg[0]);
          }
        }
        furnishRoom(type, x0, x1, side, k);
      }
    }
    // 廊下のつながり（x順に並べて隣どうし）
    const chain = doorXs.concat([[-42, nav.findIndex(n => n.x === -42 && n.y === y0 && n.z === 0)], [42, nav.findIndex(n => n.x === 42 && n.y === y0 && n.z === 0)]]);
    for (let x = -34; x <= 34; x += 8.5) chain.push([x, N(x, y0, 0)]);
    chain.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < chain.length; i++) L(chain[i - 1][1], chain[i][1]);
    // 廊下の飾り・木箱・交換所
    for (let x = -30; x <= 30; x += 20) decor.push({ kind: 'board', x, z: -2.84, y: y0 }), decor.push({ kind: 'board', x: x + 10, z: 2.84, y: y0, back: 1 });
    crate(-20 + R() * 40, (R() - 0.5) * 3, y0); crate(-36 + R() * 6, (R() - 0.5) * 3, y0);
    if (k > 0) shops.push({ id: 'fs_school' + k, x: 0, z: -2, y: y0, name: (k + 1) + '階 交換所', fixed: true, district: 'school' });
    warps.push({ id: 'w_school' + k, x: -30, z: 1.6, y: y0, name: (k + 1) + '階 廊下', district: 'school' });
    // 消火器・ロッカー（廊下の隠れ場所）
    for (const lx of [-30.5, 30.5]) { fur(lx, 2.4, 1.0, 0.7, 2.0, k, 0x546e7a, 'locker'); hide(lx, 2.4, y0, Math.PI, 'locker'); }
  }

  // ---------- 体育館（東、1階から） ----------
  const GX0 = 46, GX1 = 80, GZ0 = -16, GZ1 = 16, GH = 9;
  wallX(GX0, GX1, GZ0, 0, GH, 0xeedfc6); wallX(GX0, GX1, GZ1, 0, GH, 0xeedfc6); wallZ(GX1, GZ0, GZ1, 0, GH, 0xeedfc6);
  wallZ(GX0, GZ0, -2, 0, GH, 0xeedfc6); wallZ(GX0, 2, GZ1, 0, GH, 0xeedfc6); wallZ(GX0, -2, 2, 2.6, GH, 0xeedfc6);
  decor.push({ kind: 'gymfloor', x0: GX0, z0: GZ0, x1: GX1, z1: GZ1 });
  decor.push({ kind: 'gymroof', x0: GX0, z0: GZ0, x1: GX1, z1: GZ1, y: GH });
  for (const z of [GZ0 + 0.5, GZ1 - 0.5]) for (let x = GX0 + 4; x < GX1 - 2; x += 5) decor.push({ kind: 'window', x, z, y: 4.6, ax: 'x', out: z < 0 ? -1 : 1, gym: 1 });
  // ステージ（坂で上がる）と2階のギャラリー（はしご）
  box(GX1 - 4, 0, 8, 22, 0, 1.2, 0x8d6e63, 'stage');
  surfs.push({ kind: 'ramp', stair: true, x: GX1 - 10, z: -9, w: 4, d: 3, base: 0, rise: 1.2, dir: '+x', fl: 0 });
  surfs.push({ kind: 'ramp', stair: true, x: GX1 - 10, z: 9, w: 4, d: 3, base: 0, rise: 1.2, dir: '+x', fl: 0 });
  decor.push({ kind: 'curtain', x: GX1 - 0.5, z: 0, y: 1.2 });
  flat(GX0 + 2, GZ0, GX1 - 9, GZ0 + 2.4, 4.6, { gallery: true }); flat(GX0 + 2, GZ1 - 2.4, GX1 - 9, GZ1, 4.6, { gallery: true });
  box((GX0 + 2 + GX1 - 9) / 2, GZ0 + 2.45, GX1 - GX0 - 11, 0.1, 4.6, 5.6, 0x9e9e9e, 'fence', { fl: 0 });
  box((GX0 + 2 + GX1 - 9) / 2, GZ1 - 2.45, GX1 - GX0 - 11, 0.1, 4.6, 5.6, 0x9e9e9e, 'fence', { fl: 0 });
  decor.push({ kind: 'gallery', x0: GX0 + 2, x1: GX1 - 9, z0: GZ0, z1: GZ0 + 2.4, y: 4.6 }, { kind: 'gallery', x0: GX0 + 2, x1: GX1 - 9, z0: GZ1 - 2.4, z1: GZ1, y: 4.6 });
  const lad = (x, z, nx, nz, top, base = 0) => { const l = Math.hypot(nx, nz) || 1; ladders.push({ x, z, nx: nx / l, nz: nz / l, top, base, ry: Math.atan2(nx / l, nz / l) }); };
  lad(GX0 + 4, GZ0 + 2.75, 0, 1, 4.6); lad(GX0 + 4, GZ1 - 2.75, 0, -1, 4.6);
  for (const [x, z] of [[56, -6], [62, 6], [68, -6]]) tramps.push({ x, z, r: 1.5, y: 0 });
  decor.push({ kind: 'hoop', x: GX0 + 1.2, z: 0, ry: Math.PI / 2 }, { kind: 'hoop', x: GX1 - 9, z: 0, ry: -Math.PI / 2 });
  for (let k = 0; k < 4; k++) fur(GX0 + 10 + k * 4, -12.5, 2.4, 1.6, 0.25, 0, 0x1e88e5, 'mat');
  fur(54, 6, 1.2, 2.4, 1.1, 0, 0xd7ccc8, 'vault');
  // 体育倉庫（隠れ場所）
  // 体育倉庫（x 60〜68・z 9〜16、入口は北側）
  wallX(60, 62.6, 9, 0, 3.2, 0xbcaaa4); wallX(64.4, 68, 9, 0, 3.2, 0xbcaaa4); box(63.5, 9, 1.8, T, 2.4, 3.2, 0xbcaaa4, 'wall');
  wallZ(60, 9, GZ1, 0, 3.2, 0xbcaaa4); wallZ(68, 9, GZ1, 0, 3.2, 0xbcaaa4);
  flat(60, 9, 68, 13.4, 3.2); decor.push({ kind: 'shed', x0: 60, x1: 68, z0: 9, z1: GZ1, h: 3.2 });
  hide(62, 14.6, 0, Math.PI, 'locker'); fur(62, 15.3, 1.6, 0.8, 1.2, 0, 0xffb74d, 'boxes');
  hide(66, 14.6, 0, Math.PI, 'locker'); fur(66, 15.3, 1.6, 0.8, 1.2, 0, 0xa1887f, 'boxes');
  for (let k = 0; k < 4; k++) crate(56 + k * 5, 0, 0);
  {
    const gd = N(44, 0, 0), g0 = N(49, 0, 0), g1 = N(60, 0, 0), g2 = N(66, 0, 0), g3 = N(60, 0, -9), g4 = N(60, 0, 6), g5 = N(50, 0, 7.5), g6 = N(48, 0, -12), g7 = N(48, 0, 12);
    const lE = nav.findIndex(n => n.x === 42 && n.y === 0 && n.z === 0);
    L(lE, gd); L(gd, g0); L(g0, g1); L(g1, g2); L(g1, g3); L(g1, g4); L(g0, g5); L(g5, g7); L(g3, g6); const sd = N(63.5, 0, 7.5), si2 = N(63.5, 0, 12); L(g4, sd); L(sd, si2);
    const ga = N(GX0 + 4, 4.6, GZ0 + 1.2), gb = N(GX0 + 4, 4.6, GZ1 - 1.2); L(ga, N(60, 4.6, GZ0 + 1.2)); L(gb, N(60, 4.6, GZ1 - 1.2));
    const la = N(GX0 + 4, 0, GZ0 + 3.4), lb = N(GX0 + 4, 0, GZ1 - 3.4); L(la, ga); L(lb, gb); L(la, g6); L(la, g3); L(lb, g7);
  }
  shops.push({ id: 'fs_gym', x: 74, z: 12, y: 0, name: '体育館 交換所', fixed: true, district: 'school' });
  warps.push({ id: 'w_gym', x: 58, z: 12, y: 0, name: '体育館', district: 'school' });

  // ---------- 屋上：給水塔（はしご）・トランポリン・ベンチ ----------
  box(0, -12, 6, 6, RY, RY + 3.4, 0xcfd8dc, 'tank', { fl: FLOORS });
  lad(0, -8.65, 0, 1, RY + 3.4, RY);
  for (const [x, z] of [[-18, 8], [18, 8]]) tramps.push({ x, z, r: 1.5, y: RY });
  for (let x = -24; x <= 24; x += 16) decor.push({ kind: 'bench', x, z: 14, y: RY });
  for (let k = 0; k < 3; k++) crate(-30 + k * 30, -14, RY);
  for (let x = -30; x <= 30; x += 15) for (const z of [-12, 0, 12]) if (!nav.some(n => n.x === x && n.z === z && n.y === RY)) N(x, RY, z);
  // 屋上の点をつなぐ（格子）
  {
    const idx = (x, z) => nav.findIndex(n => n.x === x && n.z === z && n.y === RY);
    for (let x = -30; x <= 30; x += 15) for (const z of [-12, 0, 12]) {
      if (x < 30) L(idx(x, z), idx(x + 15, z));
      if (z < 12) L(idx(x, z), idx(x, z + 12));
    }
  }
  warps.push({ id: 'w_roof', x: 0, z: 6, y: RY, name: '屋上', district: 'school' });

  // ---------- 乗り物（小さいものだけ） ----------
  parked.push({ type: 'skate', x: -10, z: 1.5, y: 0, ry: Math.PI / 2 }, { type: 'skate', x: 14, z: -1.5, y: FH, ry: Math.PI / 2 }, { type: 'skate', x: -16, z: 1.5, y: 2 * FH, ry: Math.PI / 2 });
  parked.push({ type: 'scooter', x: 22, z: 1.5, y: 0, ry: Math.PI / 2 }, { type: 'scooter', x: -22, z: -1.5, y: FH, ry: -Math.PI / 2 });
  parked.push({ type: 'bike', x: -4, z: 15, y: 0, ry: 0 }, { type: 'bike', x: -2, z: 15, y: 0, ry: 0 }, { type: 'bike', x: 0, z: 15, y: 0, ry: 0 });
  parked.push({ type: 'kart', x: 52, z: 1.5, y: 0, ry: Math.PI / 2 }, { type: 'kart', x: 54, z: -2, y: 0, ry: Math.PI / 2 }, { type: 'kart', x: 66, z: -12, y: 0, ry: Math.PI / 2 });
  parked.push({ type: 'scooter', x: 30, z: -1.5, y: 2 * FH, ry: -Math.PI / 2 }, { type: 'bike', x: 0, z: 4, y: RY, ry: 0 });
  parked.push({ type: 'skate', x: 10, z: 4, y: RY, ry: Math.PI / 2 });

  // ================= 部屋の家具 =================
  function furnishRoom(type, x0, x1, side, k) {
    const y0 = k * FH, sgn = side === 'n' ? -1 : 1;
    const zIn = 3 * sgn, zOut = (side === 'n' ? Z0 : Z1);   // 廊下側・窓側
    const cx = (x0 + x1) / 2, zc = (zIn + zOut) / 2;
    const back = (v) => zIn + sgn * v;                         // 廊下側からの距離
    if (type === 'class' || type === 'computer') {
      // 黒板（西の壁）・教卓・机が並ぶ・後ろにロッカー（隠れ場所）
      decor.push({ kind: 'blackboard', x: x0 + 0.2, z: zc, y: y0, ry: Math.PI / 2 });
      fur(x0 + 2.2, zc, 0.9, 1.8, 1.0, k, 0x8d6e63, 'teacher');
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
        if (R() < 0.08) continue;
        const dx = x0 + 5 + a * 2.4, dz = back(3.2 + b * 2.8);
        fur(dx, dz, 0.75, 0.6, 0.72, k, type === 'computer' ? 0xeceff1 : 0xd7b48a, type === 'computer' ? 'pc' : 'desk');
      }
      for (let s = 0; s < 2; s++) { const lz = back(4 + s * 6); fur(x1 - 0.6, lz, 0.8, 1.6, 2.1, k, 0x90a4ae, 'locker'); hide(x1 - 0.6, lz, y0, -Math.PI / 2, 'locker'); }
      if (R() < 0.5) crate(x1 - 2, back(13), y0);
    } else if (type === 'library' || type === 'library2') {
      for (let a = 0; a < 3; a++) fur(x0 + 3 + a * 4.4, back(9), 0.8, 6, 2.2, k, 0x8d6e63, 'shelf');
      fur(cx, back(3.5), 3, 1.2, 0.75, k, 0xa1887f, 'table');
      if (type === 'library') { fur(x0 + 2, back(14), 1.6, 0.8, 1.0, k, 0x8d6e63, 'counter'); hide(x0 + 1, back(14.8), y0, 0, 'locker'); fur(x0 + 1, back(15), 0.8, 0.6, 2.0, k, 0x6d4c41, 'locker'); }
    } else if (type === 'science') {
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) fur(x0 + 4.5 + a * 6, back(4.5 + b * 6), 3.2, 1.6, 0.9, k, 0x37474f, 'lab');
      decor.push({ kind: 'skeleton', x: x1 - 1.5, z: back(14), y: y0 });
      fur(x1 - 0.6, back(4), 0.8, 2.2, 2.1, k, 0x8d6e63, 'locker'); hide(x1 - 0.6, back(4), y0, -Math.PI / 2, 'locker');
    } else if (type === 'kitchen') {
      for (let a = 0; a < 3; a++) fur(x0 + 3.5 + a * 4.2, back(7), 2.8, 1.6, 0.95, k, 0xeceff1, 'counter');
      fur(x0 + 1, back(13), 1.2, 1.2, 1.9, k, 0xe0f7fa, 'fridge');
      fur(x1 - 0.6, back(3.5), 0.8, 1.8, 2.1, k, 0xffffff, 'locker'); hide(x1 - 0.6, back(3.5), y0, -Math.PI / 2, 'locker');
    } else if (type === 'staff' || type === 'principal') {
      for (let a = 0; a < 3; a++) fur(x0 + 4 + a * 3.6, back(6), 3.0, 2.4, 0.75, k, 0x90a4ae, 'officedesk');
      if (type === 'principal') { fur(cx, back(4), 4, 1.4, 0.45, k, 0x6d4c41, 'sofa'); decor.push({ kind: 'trophy', x: x1 - 1, z: back(13), y: y0 }); }
      fur(x1 - 0.6, back(13), 0.8, 2.0, 2.1, k, 0x78909c, 'locker'); hide(x1 - 0.6, back(13), y0, -Math.PI / 2, 'locker');
    } else if (type === 'nurse') {
      for (let a = 0; a < 3; a++) { fur(x0 + 3 + a * 4, back(12), 1.2, 2.2, 0.6, k, 0xffffff, 'bed'); }
      for (let a = 0; a < 2; a++) { hide(x0 + 5 + a * 4, back(12), y0, Math.PI, 'curtain'); decor.push({ kind: 'curtainbed', x: x0 + 5 + a * 4, z: back(12), y: y0 }); }
    } else if (type === 'locker') {
      for (let a = 0; a < 5; a++) { const lx = x0 + 2 + a * 2.6; fur(lx, back(14.6), 1.0, 0.7, 2.1, k, 0x78909c, 'locker'); hide(lx, back(14.6), y0, side === 'n' ? 0 : Math.PI, 'locker'); }
      fur(cx, back(7), 8, 0.6, 0.45, k, 0x8d6e63, 'bench');
    } else if (type === 'hall') {
      // 昇降口：下駄箱の列（隠れ場所）・入口のガラス戸
      for (let a = 0; a < 3; a++) { fur(x0 + 3.5 + a * 4, back(8), 2.4, 0.6, 1.8, k, 0xbcaaa4, 'shoes'); hide(x0 + 3.5 + a * 4, back(8.7), y0, side === 'n' ? Math.PI : 0, 'locker'); }
      decor.push({ kind: 'glassdoor', x: cx, z: zOut, y: y0 });
      decor.push({ kind: 'bikerack', x: cx, z: back(12.5), y: y0 });
    } else if (type === 'store') {
      fur(cx, back(5), 6, 1.0, 1.0, k, 0xffb74d, 'counter');
      fur(cx, back(13), 8, 0.8, 1.8, k, 0xfafafa, 'shelf');
      shops.push({ id: 'fs_store', x: cx, z: back(3), y: y0, name: '購買 交換所', fixed: true, district: 'school' });
    } else if (type === 'art') {
      for (let a = 0; a < 3; a++) fur(x0 + 4 + a * 4, back(7), 2.6, 1.6, 0.8, k, 0xd7b48a, 'table');
      for (let a = 0; a < 3; a++) decor.push({ kind: 'easel', x: x0 + 4 + a * 4, z: back(11), y: y0 });
      decor.push({ kind: 'statue', x: x1 - 2, z: back(14), y: y0 });
      fur(x1 - 0.6, back(4), 0.8, 2.0, 2.1, k, 0x8d6e63, 'locker'); hide(x1 - 0.6, back(4), y0, -Math.PI / 2, 'locker');
    } else if (type === 'music') {
      fur(x0 + 3, back(12), 2.2, 1.6, 1.1, k, 0x212121, 'piano');
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) fur(x0 + 6 + a * 2.6, back(4 + b * 2.8), 0.5, 0.5, 0.48, k, 0x5d4037, 'chair');
      fur(x1 - 0.6, back(13), 0.8, 2.4, 2.1, k, 0x5d4037, 'locker'); hide(x1 - 0.6, back(13), y0, -Math.PI / 2, 'locker');
    } else if (type === 'broadcast') {
      fur(cx, back(9), 5, 1.2, 1.0, k, 0x37474f, 'console');
      wallX(x0, cx - 1.2, back(6), y0 + 1.0, y0 + 2.6, 0xb3e5fc); wallX(cx + 1.2, x1, back(6), y0 + 1.0, y0 + 2.6, 0xb3e5fc);
      fur(x1 - 0.6, back(13), 0.8, 2.0, 2.1, k, 0x37474f, 'locker'); hide(x1 - 0.6, back(13), y0, -Math.PI / 2, 'locker');
    }
  }

  const isNo = () => false;
  const world = finishWorld({
    boxes, circles, surfs, houses: [], ladders, tramps, hides, crates, decor,
    roads: [], shops, warps, parked, docks: [], districts: [], map: 'school', bound: SCHOOL_BOUND, indoor: true, rooms,
    river: { x: 9999, w: 0, zEnd: 0 }, sea: { z: 9999, x: 9999 },
    isWater: isNo, isWaterBody: isNo, isRoad: isNo,
    inBounds: (x, z) => Math.abs(x) < SCHOOL_BOUND && Math.abs(z) < SCHOOL_BOUND,
    districtAt: () => ({ id: 'school', name: '学校', ground: 0xd7b48a }),
    nav, floorH: FH, floors: FLOORS,
  });
  // 場所の名前（「2階 音楽室」など）
  world.placeName = (x, z, y = 0) => {
    if (y > RY - 1) return '屋上';
    if (x > 46) return '体育館';
    const k = fl(y);
    for (const r of rooms) if (r.k === k && x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return (k + 1) + '階 ' + r.name;
    if (Math.abs(x) > 38) return (k + 1) + '階 階段のあたり';
    return (k + 1) + '階 廊下';
  };
  world.roomAt = (x, z, y = 0) => { const k = fl(y); for (const r of rooms) if (r.k === k && x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r; return null; };
  // 自分の階の高さ
  world.floorOf = (y) => fl(y);
  // 2点の間に壁がないか（同じ高さで）
  world.clear = (a, b, y) => {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n2 = Math.ceil(d / 0.7);
    for (let i = 1; i < n2; i++) { const t = i / n2; if (world.insideSolid(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, -0.25, y)) return false; }
    return true;
  };
  // 近くの道順の点（同じ階・壁ごしでない）
  world.nearNode = (x, z, y) => {
    const cand = [];
    for (let i = 0; i < nav.length; i++) { const q = nav[i]; if (q.dead || Math.abs(q.y - y) > 1.6) continue; cand.push([(q.x - x) ** 2 + (q.z - z) ** 2, i]); }
    cand.sort((a, b) => a[0] - b[0]);
    for (let k = 0; k < Math.min(8, cand.length); k++) { const q = nav[cand[k][1]]; if (world.clear({ x, z }, q, y)) return cand[k][1]; }
    return cand.length ? cand[0][1] : 0;
  };
  // ボット用の道順（サーバーだけが使う。重いのでクライアントでは作らない）
  world.buildNav = () => {
  if (world.navNext) return;
  // 家具や壁にめりこんだ点を近くの空いている所へずらす
  for (const q of nav) {
    const ok = (x, z) => !world.collide(x, z, 0.45, q.y).hit && Math.abs(world.groundAt(x, z, q.y + 0.3) - q.y) < 0.1;
    if (ok(q.x, q.z)) continue;
    let done = false;
    for (let r = 0.5; r < 6 && !done; r += 0.5) for (let a = 0; a < 16; a++) { const x = q.x + Math.cos(a / 16 * 6.283) * r, z = q.z + Math.sin(a / 16 * 6.283) * r; if (ok(x, z)) { q.x = x; q.z = z; done = true; break; } }
  }
  // 実際に歩いて通れないつながりは捨てる（はしごは除く）
  const walk = (A, B) => {
    let x = A.x, z = A.z, y = A.y, best = 1e9, still = 0;
    for (let s = 0; s < 900; s++) {
      const dx = B.x - x, dz = B.z - z, d = Math.hypot(dx, dz); if (d < 0.3) break;
      if (d < best - 0.01) { best = d; still = 0; } else if (++still > 8) break;   // 進めなくなったらあきらめる
      const st = Math.min(0.28, d); let nx = x + dx / d * st, nz = z + dz / d * st;
      const c = world.collide(nx, nz, 0.35, y); if (c.hit) { nx = c.x; nz = c.z; }
      x = nx; z = nz; y = world.groundAt(x, z, y + 0.45);
    }
    return Math.hypot(x - B.x, z - B.z) < 0.6 && Math.abs(y - B.y) < 0.3;
  };
  for (let i = links.length - 1; i >= 0; i--) {
    const [a, b] = links[i]; const A = nav[a], B = nav[b];
    if (Math.abs(A.y - B.y) > 3) { A.ladder = B.ladder = true; continue; }
    if (!walk(A, B) || !walk(B, A)) links.splice(i, 1);
  }
  const deg = new Int16Array(nav.length); for (const [a, b] of links) { deg[a]++; deg[b]++; }
  nav.forEach((q, i) => { if (!deg[i]) q.dead = true; });
  // ---------- 道順の表（どの点からどの点へ行くには次にどこへ） ----------
  const n = nav.length, INF = 1e9;
  world.navDist = Array.from({ length: n }, () => new Float64Array(n).fill(INF));
  world.navNext = Array.from({ length: n }, () => new Int16Array(n).fill(-1));
  for (let i = 0; i < n; i++) { world.navDist[i][i] = 0; world.navNext[i][i] = i; }
  for (const [a, b] of links) {
    if (a < 0 || b < 0) continue;
    const d = Math.hypot(nav[a].x - nav[b].x, nav[a].z - nav[b].z) + Math.abs(nav[a].y - nav[b].y) * 2;
    world.navDist[a][b] = world.navDist[b][a] = d; world.navNext[a][b] = b; world.navNext[b][a] = a;
  }
  for (let m = 0; m < n; m++) for (let i = 0; i < n; i++) { const D = world.navDist, NX = world.navNext; const dim = D[i][m]; if (dim >= INF) continue; const Dm = D[m], Di = D[i], Ni = NX[i]; for (let j = 0; j < n; j++) { const v = dim + Dm[j]; if (v < Di[j]) { Di[j] = v; Ni[j] = Ni[m]; } } }

  };
  if (opts.nav) world.buildNav();
  // お金・スポーンの場所：部屋・廊下・体育館・屋上のどこか
  const areas = [];
  for (let k = 0; k < FLOORS; k++) { areas.push({ x0: -44, x1: 44, z0: -2.5, z1: 2.5, y: k * FH, w: 3 }); for (const r of rooms) if (r.k === k && r.type) areas.push({ x0: r.x0 + 0.8, x1: r.x1 - 0.8, z0: r.z0 + 0.8, z1: r.z1 - 0.8, y: k * FH, w: 1 }); }
  areas.push({ x0: 47, x1: 70, z0: -15, z1: 15, y: 0, w: 3 }, { x0: -44, x1: 44, z0: -17, z1: 17, y: RY, w: 3 });
  let aw = 0; for (const a of areas) aw += a.w;
  world.spawnPoint = (Rf) => {
    for (let t = 0; t < 80; t++) {
      let r = Rf() * aw, a = areas[0]; for (const q of areas) { r -= q.w; if (r <= 0) { a = q; break; } }
      const x = a.x0 + Rf() * (a.x1 - a.x0), z = a.z0 + Rf() * (a.z1 - a.z0);
      if (world.collide(x, z, 0.8, a.y).hit) continue;
      if (Math.abs(world.groundAt(x, z, a.y + 0.1) - a.y) > 0.05) continue;
      return { x, z, y: a.y, ry: Rf() * 6.28 };
    }
    return { x: 0, z: 0, y: 0, ry: 0 };
  };
  return world;
}
