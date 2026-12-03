// 土俵上の取組を 2D 平面 (x, z) で計算する。
import { STYLE } from './career.js';

export const R = 2.27; // 土俵の半径 (直径 4.55m)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const V = (x = 0, y = 0) => ({ x, y });
const add = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k });
const dot = (a, b) => a.x * b.x + a.y * b.y;
const len = a => Math.hypot(a.x, a.y);

export class Fighter {
  constructor(name, st, style, powerMult) {
    Object.assign(this, { name, st, style, powerMult });
    this.pos = V(); this.vel = V();
    this.stamina = 1; this.balance = 1;
    this.drive = 0; this.lateral = 0; this.brace = false;
    this.lean = 0; this.cd = 0; this.cdMax = 1; this.armTimer = 0; this.throwTimer = 0;
    this.lastMove = ''; this.lastMoveTime = -99; this.fallen = false; this.fallDir = V();
    this.hits = 0;
  }
  get M() { return this.st.weight / 150; }
  get radius() { return 0.34 + this.st.weight / 800; }
  get speed() { return (0.85 + 0.4 * this.st.muscle / 100) * (1.25 - this.M * 0.25); }
}

export class BoutSim {
  constructor(a, b) {
    this.A = a; this.B = b;
    a.pos = V(-0.55, 0); b.pos = V(0.55, 0);
    this.gripped = false; this.over = false; this.time = 0; this.kimarite = '';
    this.onCall = () => {};
    this.onImpact = () => {};
  }
  other(f) { return f === this.A ? this.B : this.A; }
  dir(f) { const o = this.other(f); const d = V(o.pos.x - f.pos.x, o.pos.y - f.pos.y); const l = len(d); return l < 1e-6 ? V(1, 0) : V(d.x / l, d.y / l); }
  get dist() { return len(V(this.A.pos.x - this.B.pos.x, this.A.pos.y - this.B.pos.y)); }
  get inContact() { return this.dist <= this.A.radius + this.B.radius + 0.04; }
  get inReach() { return this.dist <= this.A.radius + this.B.radius + 0.5; }

  tachiai(qA, henkaA, qB, henkaB) {
    if (henkaA && henkaB) henkaA = henkaB = false;
    this.charge(this.A, qA, henkaA, henkaB);
    this.charge(this.B, qB, henkaB, henkaA);
    if (henkaA || henkaB) {
      const h = henkaA ? this.A : this.B, v = this.other(h), q = h === this.A ? qB : qA;
      v.balance -= 0.25 + q * 0.4; v.lean = 1;
      this.onCall(`${h.name}、立ち合い変化！`);
      return;
    }
    const pa = qA * (0.5 + this.A.st.tachiai / 100) * this.A.M * this.A.powerMult;
    const pb = qB * (0.5 + this.B.st.tachiai / 100) * this.B.M * this.B.powerMult;
    const d = pa - pb;
    this.onImpact(1, 'clash');
    if (Math.abs(d) > 0.15) {
      (d > 0 ? this.B : this.A).balance -= Math.min(0.35, Math.abs(d) * 0.35);
      this.onCall(d > 0 ? `${this.A.name}、鋭い立ち合い！` : `${this.B.name}、踏み込み鋭い！`);
    } else this.onCall('がっちり当たった！');
  }
  charge(f, q, henka, otherHenka) {
    const dir = this.dir(f);
    if (henka) {
      const s = Math.random() < 0.5 ? 1 : -1;
      f.vel = V(-dir.y * s * 2.6 * f.speed - dir.x * 0.3, dir.x * s * 2.6 * f.speed - dir.y * 0.3);
    } else {
      const sp = (1.4 + 2.6 * q) * (0.8 + 0.4 * f.st.tachiai / 100);
      f.vel = V(dir.x * sp, dir.y * sp);
      f.lean = otherHenka ? 1 : 0.6;
    }
  }

  tsuppari(f) {
    if (this.over || f.fallen || f.cd > 0 || !this.inReach) return;
    const o = this.other(f), dir = this.dir(f);
    f.cd = f.cdMax = 0.36; f.armTimer = 0.25; f.stamina -= 0.022; f.hits++;
    if (this.gripped) {
      if (Math.random() < 0.22 + (f.st.oshi - o.st.yotsu) / 150) { this.gripped = false; o.vel = add(o.vel, dir, 0.6); this.onImpact(0.4, 'slap', o); this.onCall(`${f.name}、おっつけて四つを切った！`); }
      else this.onImpact(0.15, 'slap', o);
      return;
    }
    let dv = (1.1 + f.st.oshi * 0.022) * f.powerMult * Math.sqrt(Math.max(0.1, f.stamina)) / Math.pow(o.M, 0.7);
    if (o.brace) dv *= 0.55;
    o.vel = add(o.vel, dir, dv);
    f.vel = add(f.vel, dir, -dv * 0.12);
    o.balance -= (0.045 + f.st.oshi * 0.0007) * (o.brace ? 0.5 : 1);
    f.lastMove = 'tsuki'; f.lastMoveTime = this.time;
    this.onImpact(0.3 * (o.brace ? 0.6 : 1), 'slap', o);
  }
  grip(f) {
    if (this.over || f.fallen || f.cd > 0 || this.gripped || !this.inContact) return;
    const o = this.other(f);
    f.cd = f.cdMax = 0.6;
    const p = 0.32 + (f.st.yotsu - o.st.oshi) / 180 + (f.style === STYLE.Yotsu ? 0.12 : 0) - (o.brace ? 0.05 : 0);
    if (Math.random() < p) { this.gripped = true; this.onImpact(0.2, 'grab', o); f.lastMove = 'yori'; f.lastMoveTime = this.time; this.onCall(f.style === STYLE.Yotsu ? `${f.name}、得意の形！ がっぷり四つ！` : `${f.name}、まわしを取った！`); }
    else { f.stamina -= 0.03; this.onImpact(0, 'gripMiss', f); }
  }
  throw(f) {
    if (this.over || f.fallen || f.cd > 0 || !this.gripped) return;
    const o = this.other(f);
    f.cd = f.cdMax = 1.3; f.throwTimer = 0.6;
    let p = 0.1 + (f.st.waza - o.st.ashi) / 140 + (1 - o.balance) * 0.55 + o.lean * 0.15 + (f.style === STYLE.Gikou ? 0.1 : 0);
    p *= f.powerMult;
    if (Math.random() < clamp(p, 0.03, 0.9)) {
      const dir = this.dir(f), s = Math.random() < 0.5 ? 1 : -1;
      o.balance -= 1.5;
      o.fallDir = V(-dir.y * s + dir.x * 0.3, dir.x * s + dir.y * 0.3);
      const names = ['上手投げ', '下手投げ', '掬い投げ', '小手投げ'];
      f.lastMove = names[Math.floor(Math.random() * names.length)]; f.lastMoveTime = this.time;
      this.onCall(`${f.name}の投げ！`);
      this.onImpact(0.8, 'throw', o);
    } else {
      f.balance -= 0.25; f.stamina -= 0.08;
      o.vel = add(o.vel, this.dir(o), 0.6);
      this.onCall('投げは不発！ 残った！');
    }
  }
  hataki(f) {
    if (this.over || f.fallen || f.cd > 0 || this.gripped || !this.inReach) return;
    const o = this.other(f), dir = this.dir(f);
    f.cd = f.cdMax = 1.2; f.armTimer = 0.3;
    const p = o.lean * 0.75 + (f.st.waza - o.st.ashi) / 200 - 0.12;
    if (Math.random() < clamp(p, 0.02, 0.9)) {
      o.balance -= 1.0;
      o.vel = add(o.vel, this.dir(o), 1.6);
      o.fallDir = this.dir(o);
      f.vel = add(f.vel, dir, -0.8);
      f.lastMove = Math.random() < 0.6 ? 'はたき込み' : '引き落とし'; f.lastMoveTime = this.time;
      this.onImpact(0.5, 'slap', o);
      this.onCall(`${f.name}、はたいた！`);
    } else {
      f.balance -= 0.2;
      f.vel = add(f.vel, dir, -0.9);
      o.vel = add(o.vel, this.dir(o), 0.9);
      this.onCall('引いた！ 呼び込んでしまった！');
    }
  }

  step(dt) {
    if (this.over) return;
    this.time += dt;
    const contact = this.inContact;
    for (const f of [this.A, this.B]) {
      const dir = this.dir(f), side = V(-dir.y, dir.x);
      f.cd = Math.max(0, f.cd - dt); f.armTimer = Math.max(0, f.armTimer - dt); f.throwTimer = Math.max(0, f.throwTimer - dt);
      const stm = 0.45 + 0.55 * f.stamina;
      const driveF = (this.gripped ? 30 + f.st.yotsu * 0.55 : 26 + f.st.oshi * 0.5) * stm * f.powerMult * Math.sqrt(f.M);
      const nearEdge = len(f.pos) > R - 0.2;
      const plant = f.brace ? (15 + f.st.ashi * 0.35) * stm * (nearEdge ? 1.4 : 1) : 5 + f.st.ashi * 0.1;
      let fwd = f.drive > 0 ? f.drive * driveF + plant : f.drive * 16 * f.speed + (f.drive < -0.1 ? 0 : plant);
      if (!contact && f.drive <= 0) fwd -= plant;
      const lat = f.lateral * 14 * f.speed * (this.gripped ? 0.45 : 1);
      const F = V(dir.x * fwd + side.x * lat, dir.y * fwd + side.y * lat);
      f.vel = add(f.vel, F, dt / (f.M * 8));
      const damp = Math.exp(-3 * dt);
      f.vel.x *= damp; f.vel.y *= damp;
      f.lean += (Math.max(0, f.drive) * (this.gripped ? 0.5 : 1) - f.lean) * Math.min(1, dt * 3);

      const back = -dot(f.vel, dir);
      if (back > 0.6) f.balance -= (back - 0.6) * 0.25 * dt * (1.4 - f.st.ashi / 100);
      if (!contact && f.lean > 0.6 && dot(f.vel, dir) > 1.3) f.balance -= 0.3 * dt;
      f.balance = Math.min(1, f.balance + (0.06 + f.st.ashi * 0.001 + (f.brace ? 0.12 : 0)) * dt * f.stamina);

      const drain = (Math.max(0, f.drive) * 0.03 + (f.brace ? 0.06 : 0)) * (1.5 - f.st.stamina / 100);
      f.stamina -= drain * dt;
      if (f.drive <= 0.2 && !f.brace) f.stamina += 0.04 * dt;
      f.stamina = clamp(f.stamina, 0.05, 1);
    }
    for (const f of [this.A, this.B]) f.pos = add(f.pos, f.vel, dt);
    this.resolve();
    this.checkEnd();
  }

  resolve() {
    const A = this.A, B = this.B, minD = A.radius + B.radius;
    const d = V(B.pos.x - A.pos.x, B.pos.y - A.pos.y), dist = len(d);
    if (dist >= minD || dist < 1e-5) { if (dist > minD + 0.6) this.gripped = false; return; }
    const n = V(d.x / dist, d.y / dist);
    const va = dot(A.vel, n), vb = dot(B.vel, n);
    if (va - vb > 0) {
      const vcm = (A.M * va + B.M * vb) / (A.M + B.M);
      A.vel = add(A.vel, n, vcm - va); B.vel = add(B.vel, n, vcm - vb);
    }
    const ov = minD - dist, wa = B.M / (A.M + B.M);
    A.pos = add(A.pos, n, -ov * wa); B.pos = add(B.pos, n, ov * (1 - wa));
  }

  checkEnd() {
    const A = this.A, B = this.B;
    let l = null, out = false;
    if (A.balance <= 0 || B.balance <= 0) l = A.balance <= B.balance ? A : B;
    else if (len(A.pos) > R || len(B.pos) > R) { l = len(A.pos) > len(B.pos) ? A : B; out = true; }
    if (!l) return;
    this.over = true; this.loser = l; this.winner = this.other(l); this.outOfRing = out;
    l.fallen = !out;
    if (l.fallDir.x === 0 && l.fallDir.y === 0) { const dd = this.dir(l); l.fallDir = V(-dd.x, -dd.y); }
    const w = this.winner, recent = this.time - w.lastMoveTime < 1.5, lm = w.lastMove;
    if (recent && lm && lm !== 'tsuki' && lm !== 'yori') this.kimarite = lm;
    else if (out) {
      if (dot(l.vel, this.dir(l)) > 0.4 && w.drive <= 0.2) this.kimarite = '勇み足';
      else if (this.gripped) this.kimarite = '寄り切り';
      else this.kimarite = recent && lm === 'tsuki' ? '突き出し' : '押し出し';
    } else {
      this.kimarite = dot(l.fallDir, this.dir(l)) > 0.5 ? '突き落とし' : this.gripped ? '寄り倒し' : '押し倒し';
    }
    this.onImpact(l.fallen ? 1.2 : 0.5, l.fallen ? 'fall' : 'out', l);
    this.onCall(`${w.name}の勝ち！ 決まり手は${this.kimarite}。`);
  }
}

export class BoutAI {
  constructor(sim, me) {
    this.sim = sim; this.me = me; this.think = 0.3;
    this.rate = 0.55 - 0.37 * me.st.waza / 100;
  }
  update(dt) {
    const sim = this.sim, me = this.me;
    if (sim.over) return;
    this.think -= dt;
    const o = sim.other(me), dir = sim.dir(me);
    const myEdge = len(me.pos) / R;
    const pushedBack = dot(me.vel, dir) < -0.15;
    me.drive = me.stamina < 0.2 ? 0.35 : 1;
    me.brace = false;
    me.lateral += (0 - me.lateral) * Math.min(1, dt * 2);
    if (myEdge > 0.78 && pushedBack) {
      me.brace = true;
      if (Math.random() < me.st.waza / 100 * dt * 3) {
        const side = V(-dir.y, dir.x);
        me.lateral = dot(side, V(-me.pos.x, -me.pos.y)) > 0 ? 1 : -1;
      }
    }
    if (this.think > 0) return;
    this.think = this.rate * (0.7 + Math.random() * 0.7);
    if (me.style === STYLE.Oshi) {
      if (sim.inReach) sim.tsuppari(me);
      if (sim.gripped && Math.random() < 0.4) sim.tsuppari(me);
      if (o.lean > 0.75 && Math.random() < 0.15) sim.hataki(me);
    } else if (me.style === STYLE.Yotsu) {
      if (!sim.gripped && sim.inContact) sim.grip(me);
      else if (!sim.gripped && sim.inReach && Math.random() < 0.3) sim.tsuppari(me);
      if (sim.gripped && o.balance < 0.45 && Math.random() < 0.35) sim.throw(me);
    } else {
      if (o.lean > 0.6 && !sim.gripped && Math.random() < 0.4) sim.hataki(me);
      else if (!sim.gripped && sim.inContact && Math.random() < 0.5) sim.grip(me);
      else if (sim.gripped && (o.balance < 0.65 || Math.random() < 0.2)) sim.throw(me);
      else if (sim.inReach) sim.tsuppari(me);
    }
  }
}
