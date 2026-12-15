// ミニマップと全体マップ。ワールドは一度だけ画像に描いておき、毎フレームは切り抜いて回すだけ
import { WORLD, DISTRICTS, districtCenter } from './shared/world.js';

const H = WORLD.half, SCALE = 0.5; // 1m = 0.5px

const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export function renderWorldImage(world) {
  const S = WORLD.size * SCALE;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  const tx = (x) => (x + H) * SCALE;
  for (const d of DISTRICTS) {
    const cc = districtCenter(d);
    g.fillStyle = hex(d.ground); g.fillRect(tx(cc.x - 400), tx(cc.z - 400), 400, 400);
  }
  g.fillStyle = '#3a90c8';
  g.fillRect(tx(world.river.x - world.river.w), 0, world.river.w * 2 * SCALE, tx(world.river.zEnd + 5));
  g.fillRect(tx(world.sea.x), tx(world.sea.z), S, S);
  // 畑・滑走路・校庭・池などの地面の模様
  const DC = { field: '#d9c25a', runway: '#4a4e57', track: '#c86a44', pool: '#4fc3f7', oasis: '#3ec8e8', onsen: '#7fe0e8', pond: '#3a9ab8' };
  for (const d of world.decor) {
    const col = DC[d.kind]; if (!col) continue;
    g.fillStyle = col;
    if (d.r) { g.beginPath(); g.arc(tx(d.x), tx(d.z), d.r * SCALE, 0, 7); g.fill(); }
    else g.fillRect(tx(d.x - d.w / 2), tx(d.z - d.d / 2), d.w * SCALE, d.d * SCALE);
  }
  g.strokeStyle = '#d8d8d8'; g.lineWidth = WORLD.road * SCALE * 0.8; g.lineCap = 'square';
  g.beginPath();
  for (const r of world.roads) { g.moveTo(tx(r.x1), tx(r.z1)); g.lineTo(tx(r.x2), tx(r.z2)); }
  g.stroke();
  g.fillStyle = 'rgba(40,45,60,0.75)';
  for (const b of world.boxes) { if (b.kind === 'wall' || b.kind === 'fur' || b.kind === 'fence') continue; g.fillRect(tx(b.x - b.w / 2), tx(b.z - b.d / 2), b.w * SCALE, b.d * SCALE); }
  for (const h of world.houses) { g.fillStyle = hex(h.roofKind === 'gable' ? h.roofC : h.wallC); g.fillRect(tx(h.x - h.w / 2), tx(h.z - h.d / 2), h.w * SCALE, h.d * SCALE); }
  g.fillStyle = 'rgba(40,45,60,0.75)';
  for (const o of world.circles) {
    if (o.kind === 'hill') { g.fillStyle = '#5f8a3e'; g.beginPath(); g.arc(tx(o.x), tx(o.z), o.r * SCALE, 0, 7); g.fill(); }
    else if (o.kind === 'mountain') { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(tx(o.x), tx(o.z), o.r * SCALE, 0, 7); g.fill(); }
    else if (o.r > 1.5) { g.fillStyle = 'rgba(30,90,40,0.5)'; g.fillRect(tx(o.x) - 1, tx(o.z) - 1, 2, 2); }
  }
  g.font = 'bold 22px "Hiragino Sans", sans-serif'; g.textAlign = 'center';
  for (const d of DISTRICTS) {
    const cc = districtCenter(d);
    g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.strokeText(d.name, tx(cc.x), tx(cc.z) - 30);
    g.fillStyle = '#fff'; g.fillText(d.name, tx(cc.x), tx(cc.z) - 30);
  }
  return c;
}

// 学校：階ごとの見取り図（1階・2階・3階・屋上）
const ROOMC = { class: '#e9c897', computer: '#cfd8dc', art: '#e6cfa6', music: '#c98d72', broadcast: '#aab7c0', library: '#c47f74', library2: '#c47f74',
  science: '#d5e0e3', kitchen: '#f1ebdc', staff: '#d6cbb2', principal: '#a0605e', nurse: '#e8f4f4', locker: '#d3dadd', hall: '#dcd5c9', store: '#f0dfb5' };
export function renderSchoolImages(world) {
  const HH = world.bound, SC = 4, S = HH * 2 * SC, FH = world.floorH, NF = world.floors;
  const tx = (x) => (x + HH) * SC;
  const out = [];
  for (let k = 0; k <= NF; k++) {
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = '#5d8f4a'; g.fillRect(0, 0, S, S);
    const y0 = k * FH;
    const onK = (y) => y >= y0 - 0.05 && y < y0 + FH - 0.05;
    // 床
    g.fillStyle = k === NF ? '#a9b1b6' : '#cdbfa6';
    if (k === 0) { g.fillRect(tx(-46), tx(-19), 92 * SC, 38 * SC); }
    for (const s of world.surfs) if (s.kind === 'flat' && Math.abs(s.base - y0) < 0.05 && !s.landing) g.fillRect(tx(s.x - s.w / 2), tx(s.z - s.d / 2), s.w * SC, s.d * SC);
    if (k === 0) { g.fillStyle = '#e2b878'; g.fillRect(tx(46), tx(-16), 34 * SC, 32 * SC); }
    if (k < NF) {
      for (const r of world.rooms) if (r.k === k) { g.fillStyle = ROOMC[r.type] || '#dfe8ee'; g.fillRect(tx(r.x0), tx(r.z0), (r.x1 - r.x0) * SC, (r.z1 - r.z0) * SC); }
      g.fillStyle = '#d3dade'; g.fillRect(tx(-46), tx(-3), 92 * SC, 6 * SC);
    }
    // 階段
    for (const s of world.surfs) if (s.kind === 'ramp' && s.stair && (onK(s.base) || (s.base < y0 && s.base + s.rise > y0 - 0.1))) {
      g.fillStyle = '#9aa5ab'; g.fillRect(tx(s.x - s.w / 2), tx(s.z - s.d / 2), s.w * SC, s.d * SC);
      g.strokeStyle = '#6b767c'; g.lineWidth = 1; g.beginPath();
      if (s.dir.endsWith('z')) for (let z = s.z - s.d / 2; z <= s.z + s.d / 2; z += 0.8) { g.moveTo(tx(s.x - s.w / 2), tx(z)); g.lineTo(tx(s.x + s.w / 2), tx(z)); }
      else for (let x = s.x - s.w / 2; x <= s.x + s.w / 2; x += 0.8) { g.moveTo(tx(x), tx(s.z - s.d / 2)); g.lineTo(tx(x), tx(s.z + s.d / 2)); }
      g.stroke();
    }
    // 家具（うすく）
    g.fillStyle = 'rgba(90,70,50,0.35)';
    for (const b of world.boxes) if ((b.kind === 'fur' || b.kind === 'stage' || b.kind === 'tank') && onK(b.y0) && (k > 0 || true)) { if (k === 0 && b.y0 > 0.1 && b.x < 46) continue; g.fillRect(tx(b.x - b.w / 2), tx(b.z - b.d / 2), b.w * SC, b.d * SC); }
    // 壁
    g.fillStyle = '#3b4450';
    for (const b of world.boxes) if ((b.kind === 'wall' || b.kind === 'rail' || b.kind === 'fence') && onK(b.y0) && b.h - b.y0 > 1.0) g.fillRect(tx(b.x - b.w / 2) - 0.5, tx(b.z - b.d / 2) - 0.5, b.w * SC + 1, b.d * SC + 1);
    // 部屋の名前
    g.font = 'bold 13px "Hiragino Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const label = (t, x, z) => { g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.strokeText(t, tx(x), tx(z)); g.fillStyle = '#263238'; g.fillText(t, tx(x), tx(z)); };
    const cn = [0, 0, 0];
    if (k < NF) for (const r of world.rooms) if (r.k === k && r.type !== 'library2') { let n = r.name; if (r.type === 'class') { cn[k]++; n = `${k}-${cn[k]}`; } label(n, (r.x0 + r.x1) / 2 + (r.type === 'library' ? 7.6 : 0), (r.z0 + r.z1) / 2); }
    if (k === 0) label('体育館', 63, 0);
    for (const sx of [-1, 1]) label('階段', sx * 42, 7.5);
    if (k === NF) label('屋上', 0, 4);
    c.H = HH; c.SC = SC; c.range = 42; c.label = k === NF ? '屋上' : (k + 1) + 'F';
    out.push(c);
  }
  return { floors: out, indoor: true };
}

function drawMarker(g, x, y, color, r = 5, shape = 'dot', label) {
  g.fillStyle = color; g.strokeStyle = '#000'; g.lineWidth = 1.5;
  g.beginPath();
  if (shape === 'square') g.rect(x - r, y - r, r * 2, r * 2);
  else if (shape === 'diamond') { g.moveTo(x, y - r * 1.3); g.lineTo(x + r, y); g.lineTo(x, y + r * 1.3); g.lineTo(x - r, y); g.closePath(); }
  else g.arc(x, y, r, 0, Math.PI * 2);
  g.fill(); g.stroke();
  if (label) { g.font = 'bold 11px sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(label, x, y + 3.5); }
}

// markers: [{x,z,color,shape,r,label,pulse}]
export function drawMinimap(cv, img, me, yaw, markers, t) {
  const g = cv.getContext('2d');
  const Hh = img.H || H, SCL = img.SC || SCALE;
  const W = cv.width, R = W / 2, range = img.range || 220; // 半径220m（学校は42m）
  const k = R / range; // px/m
  g.save();
  g.clearRect(0, 0, W, W);
  g.beginPath(); g.arc(R, R, R, 0, Math.PI * 2); g.clip();
  g.fillStyle = img.H ? '#5d8f4a' : '#2f7fb5'; g.fillRect(0, 0, W, W);
  g.translate(R, R);
  g.rotate(yaw);
  const f = k / SCL;
  g.drawImage(img, -(me.x + Hh) * k, -(me.z + Hh) * k, img.width * f, img.height * f);
  for (const m of markers) {
    let dx = (m.x - me.x) * k, dz = (m.z - me.z) * k;
    const d = Math.hypot(dx, dz);
    if (d > R - 8) { if (!m.edge) continue; dx *= (R - 8) / d; dz *= (R - 8) / d; }
    g.save(); g.translate(dx, dz); g.rotate(-yaw);
    const r = (m.r || 5) * (m.pulse ? 1 + 0.25 * Math.sin(t * 8) : 1);
    drawMarker(g, 0, 0, m.color, r, m.shape, m.label);
    g.restore();
  }
  g.restore();
  // 自分（常に上向きの矢印）
  g.fillStyle = '#ffd23f'; g.strokeStyle = '#000'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(R, R - 9); g.lineTo(R + 6, R + 7); g.lineTo(R, R + 3); g.lineTo(R - 6, R + 7); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center';
  const nx = R + Math.sin(yaw) * (R - 10), ny = R - Math.cos(yaw) * (R - 10);
  g.fillText('N', nx, ny + 4);
  // 今いる階
  if (img.label) { g.font = 'bold 15px sans-serif'; g.lineWidth = 3; g.strokeStyle = '#000'; g.strokeText(img.label, R, W - 12); g.fillStyle = '#ffd23f'; g.fillText(img.label, R, W - 12); }
}

export function drawBigMap(cv, img, me, yaw, markers, t) {
  const g = cv.getContext('2d');
  const Hh = img.H || H;
  const W = cv.width, k = W / (Hh * 2);
  g.drawImage(img, 0, 0, W, W);
  const tx = (x) => (x + Hh) * k;
  for (const m of markers) {
    const r = (m.r || 5) * 1.2 * (m.pulse ? 1 + 0.25 * Math.sin(t * 8) : 1);
    drawMarker(g, tx(m.x), tx(m.z), m.color, r, m.shape, m.label);
    if (m.name) { g.font = '12px sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(m.name, tx(m.x), tx(m.z) - 10); }
  }
  g.save(); g.translate(tx(me.x), tx(me.z)); g.rotate(-yaw);
  g.fillStyle = '#ffd23f'; g.strokeStyle = '#000'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, -12); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke();
  g.restore();
  if (img.label) { g.font = 'bold 22px sans-serif'; g.textAlign = 'left'; g.lineWidth = 4; g.strokeStyle = '#000'; g.strokeText(img.label + '（M：とじる）', 10, 28); g.fillStyle = '#ffd23f'; g.fillText(img.label + '（M：とじる）', 10, 28); }
}
