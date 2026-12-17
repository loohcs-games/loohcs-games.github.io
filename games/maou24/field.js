// 野原の仕組み。DOM にも three.js にも触れない。step(dt, 入力) で進み、起きたことを ev に積む
(function (root) {
'use strict';
const C = typeof module !== 'undefined' ? require('./core.js') : root.CORE;
const R = 31, S = C.SEASONS, TAU = Math.PI * 2;
// 左奥が春、右奥が夏、右手前が秋、左手前が冬
const seasonAt = (x, z) => z < 0 ? (x < 0 ? 0 : 1) : (x >= 0 ? 2 : 3);
const CENTER = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const POND = { x: 13.5, z: -11.5, rx: 5.4, rz: 3.6 };
const inPond = (x, z, pad) => { const a = (x - POND.x) / (POND.rx + pad), b = (z - POND.z) / (POND.rz + pad); return a * a + b * b < 1; };
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// 地面の高さ
function ground(x, z) {
  const d = Math.hypot(x, z); let y = 0.35 * Math.sin(x * 0.21 + 1) * Math.cos(z * 0.19) * sm(5, 12, d);
  const p = Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz); y = y * sm(0.9, 1.5, p) - 0.7 * (1 - sm(0.72, 1.06, p));
  return y + 7 * sm(R + 1, R + 22, d) * (0.6 + 0.4 * Math.sin(x * 0.13) * Math.cos(z * 0.11));
}
function daisH(x, z) { const d = Math.hypot(x, z); return d < 2.7 ? 0.75 : d < 3.4 ? 0.5 : d < 4.1 ? 0.25 : 0; }
// ふれると何か起きるもの
const SPOTS = [
  { id: 'gate', x: 0, z: 0.2, r: 2.6, name: '神殿の鍵' },
  { id: 'tree', x: -15, z: -15, r: 2.9, name: '大桜', solid: 1.1 },
  { id: 'well', x: 7, z: -19, r: 2.0, name: '古い井戸', solid: 1.0 },
  { id: 'dummy', x: 12, z: 9, r: 1.8, name: 'かかし', solid: 0.6 },
  { id: 'grave', x: -13, z: 13, r: 1.9, name: '先代の墓', solid: 0.7 },
];
function layout() { // 木と岩。いつも同じ
  const r = C.rng(2412), trees = [], rocks = [], ok = (x, z, d) => Math.hypot(x, z) > 7.5 && !inPond(x, z, 1.4) && !SPOTS.some(s => Math.hypot(s.x - x, s.z - z) < 4.4) && !trees.some(t => Math.hypot(t.x - x, t.z - z) < d);
  for (let i = 0; i < 2600 && trees.length < 170; i++) {
    const a = r() * TAU, d = i < 1300 ? 8 + r() * 22 : R + 0.5 + r() * 12, x = Math.cos(a) * d, z = Math.sin(a) * d, inside = d < R;
    if (Math.abs(x) < 1.7 && z > 0 && inside) continue;
    if (ok(x, z, inside ? 6.6 : 2.7) && (!inside || trees.filter(t => t.in).length < 32)) trees.push({ x, z, s: 0.8 + r() * 0.55 + (inside ? 0 : 0.35), season: seasonAt(x, z), in: inside, k: r() });
  }
  for (let i = 0; i < 70; i++) { const a = r() * TAU, d = 6 + r() * 25, x = Math.cos(a) * d, z = Math.sin(a) * d; if (ok(x, z, 2)) rocks.push({ x, z, s: 0.25 + r() * 0.55, k: r() }); }
  return { trees, rocks };
}
const LAY = layout();
class Field {
  constructor(h, seed) {
    this.h = h; this.r = C.rng(seed || 1); this.x = 0; this.z = 5.4; this.dir = 'up'; this.flip = 1; this.moving = false; this.t = 0; this.hp = C.stats(h).hp;
    this.foes = []; this.ev = []; this.atk = 0; this.safe = 0; this.quiet = 9; this.combo = 0; this.comboT = 0; this.things = []; this.star = 0; this.spite = 0; this.power = 0;
    this.bloom = 0; this.bloomT = 55; this.once = {}; this.lost = null; this.zero = false; this.wait = []; this.goal = null; this.cd = {};
    for (let s = 0; s < 4; s++) { for (let i = 0; i < 15; i++) this.spawn(s, i < 7 ? 0 : i < 11 ? 1 : 2, true); this.spawn(s, 3, true); }
    this.next = { chest: 14, star: 32, lost: 48, peddler: 75 };
  }
  emit(t, o) { this.ev.push(Object.assign({ t }, o)); }
  blocked(x, z, rad) {
    if (Math.hypot(x, z) > R - 0.5 || inPond(x, z, 0.2)) return true;
    for (const t of LAY.trees) if (t.in && Math.hypot(t.x - x, t.z - z) < 0.45 * t.s + rad) return true;
    for (const s of SPOTS) if (s.solid && Math.hypot(s.x - x, s.z - z) < s.solid + rad) return true;
    for (const px of [-1.75, 1.75]) if (Math.hypot(px - x, -0.7 - z) < 0.5 + rad) return true;
    return Math.abs(x) < 1.7 && z < -0.5 && z > -1.6;
  }
  place(season, lo, hi, far) {
    for (let i = 0; i < 60; i++) {
      const a = Math.atan2(CENTER[season][1], CENTER[season][0]) + (this.r() - 0.5) * 1.35, d = lo + this.r() * (hi - lo), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (!this.blocked(x, z, 0.8) && Math.hypot(x - this.x, z - this.z) > far) return [x, z];
    }
    return [CENTER[season][0] * 12, CENTER[season][1] * 12];
  }
  spawn(season, ring, first) {
    const [x, z] = this.place(season, [6.5, 11, 17, 23][ring], [14, 21, 28, 26][ring], first ? 4 : 8);
    const f = C.foe(this.h, ring, season ); f.id = this.uid = (this.uid || 0) + 1; Object.assign(f, { x, z, hx: x, hz: z, size: C.RING[ring].size, st: 'walk', tm: this.r() * 2, vx: 0, vz: 0, kx: 0, kz: 0, flash: 0, born: this.t, flip: 1 });
    this.foes.push(f); return f;
  }
  move(o, dx, dz, rad) { if (!this.blocked(o.x + dx, o.z, rad)) o.x += dx; if (!this.blocked(o.x, o.z + dz, rad)) o.z += dz; }
  exp(e, x, z) {
    const g = C.gainExp(this.h, e); this.emit('exp', { e, x, z });
    if (g.up) { this.hp = C.stats(this.h).hp; this.emit('level', { up: g.up, lv: this.h.lv, wake: g.wake }); this.check(); }
    return g.up;
  }
  check() { if (!this.zero && C.ruler(this.h, 0) === 0) { this.zero = true; this.emit('zero'); } }
  mul(season) { return (1 + Math.min(1, this.combo * 0.04)) * (this.star > 0 ? 2 : 1) * (this.spite > 0 ? 1.5 : 1) * (season === this.bloom ? 1.6 : 1); }
  item(kind, season, lv, q, x, z) { const it = C.makeItem(this.h, kind, S[season], lv, q); this.emit('item', { it, x, z }); this.check(); return it; }
  kill(f) {
    f.dead = true; this.h.kills++; this.combo++; this.comboT = 4.5; this.emit('kill', { f, combo: this.combo });
    this.exp(f.exp * this.mul(f.season), f.x, f.z);
    const chance = [0.18, 0.24, 0.34, 1][f.ring];
    if (this.r() < chance) { let q = C.pickQ(this.r); if (f.ring === 3 && q[1] < 2.6) q = C.QUALITY[2]; this.item(this.r() < 0.42 ? 'weapon' : 'armor', f.season, f.lv, q, f.x, f.z); }
    this.wait.push({ t: f.ring === 3 ? 38 : 2 + this.r() * 2.5, season: f.season, ring: f.ring });
  }
  strike(f) {
    const s = C.stats(this.h), crit = this.r() < 0.1, dmg = Math.max(1, Math.floor(s.atk * (0.88 + this.r() * 0.24) * (crit ? 3 : 1) * (this.power > 0 ? 3 : 1)));
    f.hp -= dmg; f.flash = 0.14; const d = Math.hypot(f.x - this.x, f.z - this.z) || 1, k = [9, 7, 4.5, 1][f.ring]; f.kx = (f.x - this.x) / d * k; f.kz = (f.z - this.z) / d * k;
    if (f.ring < 2 && f.st === 'wind') { f.st = 'walk'; f.tm = 0.4; } if (f.ring > 0) f.angry = 6;
    this.emit('hit', { f, dmg, crit }); if (f.hp <= 0) this.kill(f);
  }
  hurt(atk, f) {
    const d = C.bite(atk, C.stats(this.h).def); this.hp -= d; this.quiet = 0; this.emit('ouch', { dmg: d, f });
    if (this.hp <= 0) { this.hp = C.stats(this.h).hp; this.combo = 0; this.x = 0; this.z = 5.4; this.goal = null; this.safe = 2; for (const g of this.foes) { g.angry = 0; } this.emit('faint', { f }); }
  }
  near() { // いま決定キーで触れるもの
    let best = null, bd = 9; for (const s of SPOTS.concat(this.things)) { if (s.gone || s.follow) continue; const d = Math.hypot(s.x - this.x, s.z - this.z); if (d < s.r && d < bd && !(this.cd[s.id] > 0)) { best = s; bd = d; } } return best;
  }
  step(dt, inp) {
    this.t += dt; const h = this.h, s = C.stats(h); this.quiet += dt; this.atk -= dt; this.safe -= dt; this.star = Math.max(0, this.star - dt); this.spite = Math.max(0, this.spite - dt); this.power = Math.max(0, this.power - dt);
    for (const k in this.cd) this.cd[k] -= dt;
    if (this.combo && (this.comboT -= dt) < 0) this.combo = 0;
    if (this.quiet > 2) this.hp = Math.min(s.hp, this.hp + s.hp * 0.1 * dt);
    if ((this.bloomT -= dt) < 0) { this.bloom = (this.bloom + 1) % 4; this.bloomT = 55; this.emit('bloom', { s: this.bloom }); }
    // 歩く
    let mx = inp.x || 0, mz = inp.z || 0;
    if (mx || mz) this.goal = null;
    else if (this.goal) { mx = this.goal.x - this.x; mz = this.goal.z - this.z; if (Math.hypot(mx, mz) < 0.25) { this.goal = null; mx = mz = 0; } }
    const m = Math.hypot(mx, mz); this.moving = m > 0;
    if (m) { mx /= m; mz /= m; const ox = this.x, oz = this.z; this.move(this, mx * 7 * dt, mz * 7 * dt, 0.32); if (this.goal && Math.hypot(this.x - ox, this.z - oz) < 0.01) this.goal = null;
      if (Math.abs(mx) > Math.abs(mz) * 0.9) { this.dir = 'side'; this.flip = mx < 0 ? -1 : 1; } else this.dir = mz < 0 ? 'up' : 'down'; }
    // 斬る。近くにいれば勝手に斬る
    if (this.atk <= 0) {
      let b = null, bd = 99; for (const f of this.foes) { const d = Math.hypot(f.x - this.x, f.z - this.z) - f.size * 0.45; if (d < 1.35 && d < bd) { b = f; bd = d; } }
      if (b) { this.atk = 0.27; this.swing = this.t; const dx = b.x - this.x, dz = b.z - this.z; if (Math.abs(dx) > Math.abs(dz) * 0.9) { this.dir = 'side'; this.flip = dx < 0 ? -1 : 1; } else this.dir = dz < 0 ? 'up' : 'down'; this.strike(b); }
    }
    // 魔物
    for (const f of this.foes) {
      if (f.dead) continue; const Rg = C.RING[f.ring], dx = this.x - f.x, dz = this.z - f.z, d = Math.hypot(dx, dz) || 1; f.flash -= dt; f.tm -= dt; f.angry = Math.max(0, (f.angry || 0) - dt);
      if (f.kx || f.kz) { this.move(f, f.kx * dt, f.kz * dt, 0.3); const q = Math.exp(-9 * dt); f.kx *= q; f.kz *= q; if (Math.abs(f.kx) + Math.abs(f.kz) < 0.2) f.kx = f.kz = 0; }
      const reach = 1.05 + f.size * 0.5, see = this.safe < 0 && Math.hypot(this.x, this.z) > 4.6 && (d < Rg.see || f.angry > 0) && Math.hypot(f.x - f.hx, f.z - f.hz) < 13;
      if (f.st === 'wind') { if (f.tm < 0) { f.st = 'rest'; f.tm = 0.9; this.emit('swipe', { f }); if (d < reach + 0.35 && this.safe < 0) this.hurt(f.atk * (0.9 + this.r() * 0.2), f); } }
      else if (f.st === 'rest') { if (f.tm < 0) f.st = 'walk'; }
      else if (see) { f.flip = dx < 0 ? -1 : 1; if (d < reach) { f.st = 'wind'; f.tm = f.ring === 3 ? 0.65 : 0.5; this.emit('wind', { f }); } else this.move(f, dx / d * Rg.spd * dt, dz / d * Rg.spd * dt, 0.3); }
      else { if (f.tm < 0) { f.tm = 1 + this.r() * 2.5; const a = this.r() * TAU, go = this.r() < 0.6, hx = f.hx - f.x, hz = f.hz - f.z, hd = Math.hypot(hx, hz); f.vx = go ? Math.cos(a) : 0; f.vz = go ? Math.sin(a) : 0; if (hd > 4) { f.vx = hx / hd; f.vz = hz / hd; } if (f.vx) f.flip = f.vx < 0 ? -1 : 1; } this.move(f, f.vx * Rg.spd * 0.5 * dt, f.vz * Rg.spd * 0.5 * dt, 0.3); }
    }
    this.foes = this.foes.filter(f => !f.dead);
    for (const f of this.foes) if (f.ring < 3 && h.lv - f.lv > 7 && Math.hypot(f.x - this.x, f.z - this.z) > 15) { f.dead = true; this.wait.push({ t: 0, season: f.season, ring: f.ring }); } // 弱すぎる魔物は、見えない所で入れかわる
    this.foes = this.foes.filter(f => !f.dead);
    for (const w of this.wait) w.t -= dt; const due = this.wait.filter(w => w.t < 0); if (due.length) { this.wait = this.wait.filter(w => w.t >= 0); for (const w of due) { const f = this.spawn(w.season, w.ring); if (w.ring === 3) this.emit('lord', { f }); } }
    // 拾うもの、会うもの
    for (const k in this.next) if ((this.next[k] -= dt) < 0) this.appear(k);
    for (const o of this.things) {
      o.age += dt; if (o.follow) { const d = Math.hypot(this.x - o.x, this.z - o.z); if (d > 1.5) { o.x += (this.x - o.x) / d * Math.min(6.6, d * 3) * dt; o.z += (this.z - o.z) / d * Math.min(6.6, d * 3) * dt; } if (seasonAt(o.x, o.z) === o.home && Math.hypot(o.x, o.z) > 14) { o.gone = true; this.emit('home', { o }); this.exp(C.need(h.lv) * 4, o.x, o.z); } }
      else if (!o.gone && (o.id === 'chest' || o.id === 'star') && Math.hypot(this.x - o.x, this.z - o.z) < 1.3) this.touch(o);
    }
    this.things = this.things.filter(o => !o.gone && (o.follow || o.age < o.life));
  }
  appear(k) {
    this.next[k] = { chest: 22, star: 45, lost: 80, peddler: 95 }[k] * (0.8 + this.r() * 0.4); if (this.things.some(o => o.id === k)) return;
    const s = k === 'lost' ? (seasonAt(this.x, this.z) + 2) % 4 : Math.floor(this.r() * 4), [x, z] = this.place(s, 8, 22, 6);
    const o = { id: k, x, z, r: 1.7, age: 0, life: { chest: 60, star: 25, lost: 70, peddler: 50 }[k], season: s, name: { chest: '宝箱', star: '星のかけら', lost: '迷子のぷに', peddler: '旅の商人' }[k] };
    if (k === 'lost') { o.home = (s + 2) % 4; o.life = 150; } this.things.push(o); this.emit('appear', { o });
  }
  // 決定キー。画面が開くものは文を返す
  touch(o) {
    const h = this.h, r = this.r; if (o.gone) return null;
    switch (o.id) {
      case 'chest': { o.gone = true; let q = C.pickQ(r); if (q[1] < 1.6) q = C.QUALITY[1]; this.emit('open', { o }); this.item(r() < 0.5 ? 'weapon' : 'armor', o.season, h.lv + 3, q, o.x, o.z); return null; }
      case 'star': o.gone = true; this.star = 22; this.emit('star', { o }); return null;
      case 'lost': if (o.follow) return null; o.follow = true; return { who: '迷子のぷに', text: ['ついてくる。', `${['春', '夏', '秋', '冬'][o.home]}の奥へ 帰りたいらしい。`] };
      case 'tree': { this.cd.tree = 90; this.hp = C.stats(h).hp; const up = this.exp(C.need(h.lv) * 3, this.x, this.z); this.emit('sleep'); return { who: '大桜', text: ['木の下で すこし眠った。', `夢の中で 修行した。レベルが ${up} 上がっていた。`] }; }
      case 'well': { this.cd.well = 70; this.power = 25; this.emit('power'); return { who: '古い井戸', text: ['「つよく なりたいか」', '井戸の底から 声がした。25秒のあいだ 攻撃が3倍になる。'] }; }
      case 'dummy': { this.cd.dummy = 1.2; const d = Math.floor(C.stats(h).atk * 2 * (this.power > 0 ? 3 : 1)); this.emit('dummy', { dmg: d, x: o.x, z: o.z }); return null; }
      case 'grave': { const n = Math.max(0, ...Object.keys(h.seen || {}).map(k => +k + 1)); return { who: '先代の墓', text: [
        ['ここに先代ねむる。', '享年 いちげき。'],
        ['「ふつうの攻撃」は 斬る技だ。', '秋の大よろいが 斬に強い。ただし 守りが 技の威力を こえていれば いくらでも 0 だ。'],
        ['「劫火」は 火の技だ。', '夏のよろいで 威力が 四分の一になる。冬の国で 着ていたら 笑われた。'],
        ['「星の凍る夜」は 氷の技だ。', '冬のよろいが要る。夏のよろいで受けるな。二倍だ。'],
        ['「四季の終わり」は 呪 火 氷 斬 の順にくる。', '四着すべてを そろえて 着がえながら戦え。わたしは 三着だった。']][n] }; }
      case 'peddler': if (C.grow(h.weapon.lv) * h.weapon.q >= C.grow(h.lv + 4) * 5) return { who: '旅の商人', text: ['「その剣より いい物は 持っていない。」', '商人は くやしそうだ。'] }; return { who: '旅の商人', text: [`レベルを ${Math.max(1, Math.round(h.lv * 0.06))} くれたら`, '伝説の剣を あげよう。'], ask: ['わたす', 'やめておく'], yes: () => this.trade(o) };
      case 'gate': return { who: '神殿の鍵', text: ['鍵が ひとりでに 浮いている。', '魔王と 戦いますか。'], ask: ['戦う', 'まだ やめておく'], yes: () => this.emit('boss') };
    }
  }
  trade(o) { const h = this.h, n = Math.max(1, Math.round(h.lv * 0.06)); o.gone = true; if (h.lv <= n) { this.emit('say', { text: '商人は レベルを見て だまって 去った。' }); return; } h.lv -= n; h.exp = 0; this.hp = Math.min(this.hp, C.stats(h).hp); this.item('weapon', o.season, h.lv + n + 4, C.QUALITY[3], o.x, o.z); }
}
const api = { Field, ground, daisH, seasonAt, SPOTS, POND, LAY, R, inPond, sm };
if (typeof module !== 'undefined') module.exports = api; root.FIELD = api;
})(typeof window !== 'undefined' ? window : globalThis);
