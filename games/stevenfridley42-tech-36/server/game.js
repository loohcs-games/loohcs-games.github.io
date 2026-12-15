// 1試合ぶんの状態とルール。捕獲・お金・購入・アイテム効果・勝敗はすべてここ（サーバー）で判定する。
import { CONFIG as C, COSTUME_IDS, EMOTES, PHRASES } from '../shared/config.js';
import { WORLD, randomRoadPoint, randomOpenPoint, districtCenter, DISTRICTS } from '../shared/world.js';

const R = Math.random;
const now = () => Date.now() / 1000;
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
const COLORS = [0x3a86ff, 0x8338ec, 0x06d6a0, 0xffbe0b, 0xfb5607, 0x00b4d8, 0x90be6d, 0xf15bb5, 0x9b5de5, 0x43aa8b];

export class Match {
  constructor(room, world) {
    this.room = room;
    this.world = world;
    this.IN = !!world.indoor;     // 建物の中のマップ（学校）
    this.map = world.map;
    // 建物の中は狭いので、お金・乗り物・交換所の数を減らす
    this.cfg = this.IN ? { money: 170, vehicles: 4, shops: 1, spreadR: 18, spreadH: 40 } : { money: C.moneyCount, vehicles: C.randomVehicleCount, shops: C.randomShopCount, spreadR: 150, spreadH: 350 };
    this.t0 = now();
    this.minutes = room.settings.minutes;
    this.playStart = this.t0 + C.countdownSec;
    this.endsAt = this.playStart + this.minutes * 60;
    this.phase = 'countdown';
    this.players = new Map();
    this.vehicles = new Map();
    this.money = new Map();
    this.smokes = [];
    this.marks = [];     // イベントでマップに出す印
    this.shops = [];
    this.nextMoneyId = 1;
    this.nextVid = 1;
    this.lastPing = 0;
    this.nextEvent = this.playStart + 60 + R() * 40;
    this.revealUntil = 0;
    this.moneyTimer = 0;
    this.log = [];
    this.crates = new Map();   // 壊せる木箱 id -> {on, back}
    this.hideBy = new Map();   // 隠れ場所 id -> プレイヤーid
    this.setup();
  }

  // ---------- 試合の準備（毎試合すべて新しく作る） ----------
  setup() {
    const members = this.room.roster();             // 人間＋ボット
    const ids = members.map(m => m.id);
    const nh = Math.min(this.room.settings.hunters || C.huntersFor(ids.length), ids.length - 1);
    const shuffled = ids.slice().sort(() => R() - 0.5);
    if (this.room.devHunter && shuffled.includes(this.room.devHunter)) { shuffled.splice(shuffled.indexOf(this.room.devHunter), 1); shuffled.unshift(this.room.devHunter); }
    // ひとり用：選んだ役（鬼なら先頭＝鬼、逃走者なら最後＝逃走者）
    const pr = this.room.prefRole;
    if (pr && pr.role !== 'any' && shuffled.includes(pr.id)) { shuffled.splice(shuffled.indexOf(pr.id), 1); if (pr.role === 'hunter') shuffled.unshift(pr.id); else shuffled.push(pr.id); }
    const hunters = new Set(shuffled.slice(0, nh));

    // スポーン：逃走者どうし150m以上、鬼は逃走者から350m以上離す
    const placed = [];
    const order = shuffled.slice(nh).concat(shuffled.slice(0, nh));
    for (const id of order) {
      const isH = hunters.has(id);
      let best = null;
      for (let t = 0; t < 120; t++) {
        const p = randomRoadPoint(R, this.world);
        let ok = true;
        for (const q of placed) {
          const need = (isH || q.h) ? this.cfg.spreadH : this.cfg.spreadR;
          if (dist2(p, q) + ((p.y || 0) - (q.y || 0)) ** 2 * 16 < need * need) { ok = false; break; }
        }
        best = p; if (ok) break;
      }
      placed.push({ x: best.x, z: best.z, y: best.y || 0, h: isH });
      const m = members.find(mm => mm.id === id);
      this.players.set(id, {
        id, name: m.name, bot: m.bot, conn: m.conn || null, color: COLORS[members.indexOf(m) % COLORS.length],
        costume: COSTUME_IDS.includes(m.costume) ? m.costume : COSTUME_IDS[Math.floor(R() * COSTUME_IDS.length)],
        hide: null, hideAt: 0, emoteReady: 0, chatReady: 0,
        role: isH ? 'hunter' : 'runner', alive: true,
        x: best.x, y: best.y || 0, z: best.z, ry: best.ry, lastT: now(), run: false,
        hc: 0, inv: [], fx: {}, catchReady: 0, invuln: 0, veh: null,
        stamina: C.staminaMax, cheerReady: 0,
        stats: { picked: 0, bought: [], used: [], dist: 0, catches: 0 },
        ai: { goal: null, node: null, think: 0, pathT: 0, ni: null },
      });
    }

    for (const c of this.world.crates) this.crates.set(c.id, { on: true, back: 0, x: c.x, z: c.z, y: c.y || 0 });
    // 乗り物：固定配置＋ランダム配置
    for (const v of this.world.parked) this.addVehicle(v.type, v.x, v.z, v.ry, true, v.y || 0);
    const landTypes = this.IN ? ['skate', 'scooter', 'bike'] : ['compact', 'compact', 'sports', 'suv', 'bike', 'bike', 'bus', 'scooter', 'skate', 'police', 'kart'];
    for (let k = 0; k < this.cfg.vehicles; k++) {
      const p = randomRoadPoint(R, this.world);
      if (this.IN) { this.addVehicle(landTypes[Math.floor(R() * landTypes.length)], p.x, p.z, p.ry, false, p.y); continue; }
      const off = 4.5 * (R() < 0.5 ? 1 : -1);
      const vert = p.ry === 0;
      this.addVehicle(landTypes[Math.floor(R() * landTypes.length)], p.x + (vert ? off * 0.3 : 0), p.z + (vert ? 0 : off * 0.3), p.ry, false);
    }

    // お金
    for (let k = 0; k < this.cfg.money; k++) this.spawnMoney();

    // 固定交換所＋ランダム交換所
    this.shops = this.world.shops.map(s => ({ ...s }));
    for (let k = 0; k < this.cfg.shops; k++) this.shops.push(this.randomShop('rs' + k, 'ランダム交換所'));
  }

  randomShop(id, name, ttl = 0) {
    if (this.IN) { const p = this.world.spawnPoint(R); return { id, x: p.x, z: p.z, y: p.y, name, fixed: false, until: ttl ? now() + ttl : 0 }; }
    const i = 1 + Math.floor(R() * (WORLD.cells - 1)), j = 1 + Math.floor(R() * (WORLD.cells - 1));
    const x = -WORLD.half + i * WORLD.grid + 10, z = -WORLD.half + j * WORLD.grid + 10;
    const p = this.world.isWater(x, z) || this.world.insideSolid(x, z, -1) ? randomRoadPoint(R, this.world, true) : { x, z };
    return { id, x: p.x, z: p.z, name: name, fixed: false, until: ttl ? now() + ttl : 0 };
  }

  addVehicle(type, x, z, ry, fixed, y = 0) {
    const id = this.nextVid++;
    this.vehicles.set(id, { id, type, x, z, y, ry, driver: null, fixed });
    return id;
  }

  spawnMoney(at) {
    let total = 0; for (const m of C.moneyTypes) total += m.weight;
    let r = R() * total, type = C.moneyTypes[0];
    for (const m of C.moneyTypes) { r -= m.weight; if (r <= 0) { type = m; break; } }
    const p = at || (R() < 0.55 ? randomOpenPoint(R, this.world) : randomRoadPoint(R, this.world, true));
    const id = this.nextMoneyId++;
    const item = { id, t: type.id, v: type.value, x: p.x, z: p.z, y: p.y || 0 };
    this.money.set(id, item);
    return item;
  }

  // ---------- 送信 ----------
  send(p, msg) { if (p.conn && p.conn.open) p.conn.send(msg); }
  broadcast(msg) { const s = JSON.stringify(msg); for (const p of this.players.values()) this.send(p, s); }

  startPayload(p) {
    return {
      type: 'start',
      you: p.id, role: p.role,
      players: [...this.players.values()].map(q => ({ id: q.id, name: q.name, role: q.role, color: q.color, costume: q.costume, bot: q.bot, alive: q.alive })),
      crates: [...this.crates.entries()].filter(([, c]) => !c.on).map(([id]) => id),
      hidden: p.hide, y: p.y,
      money: [...this.money.values()].map(m => [m.id, m.t, Math.round(m.x * 10) / 10, Math.round(m.z * 10) / 10, Math.round((m.y || 0) * 10) / 10]),
      vehicles: [...this.vehicles.values()].map(v => [v.id, v.type, v.x, v.z, v.ry, v.driver, v.y || 0]),
      map: this.map,
      shops: this.shops,
      warps: this.world.warps,
      x: p.x, z: p.z, ry: p.ry,
      playStart: this.playStart, endsAt: this.endsAt, serverNow: now(),
      smokes: this.smokes, marks: this.marks,
    };
  }

  meState(p) {
    return { type: 'me', hc: p.hc, inv: p.inv, fx: p.fx, catchReady: p.catchReady, alive: p.alive, veh: p.veh, invuln: p.invuln, hide: p.hide, serverNow: now() };
  }
  sendMe(p) { this.send(p, this.meState(p)); }

  announce(text, kind = 'info', extra = {}) { this.broadcast({ type: 'ev', kind, text, ...extra }); }

  // ---------- クライアントからの入力 ----------
  handle(p, msg) {
    if (!p) return;
    const t = now();
    switch (msg.type) {
      case 'st': return this.onState(p, msg, t);
      case 'pickup': return this.onPickup(p, msg.id);
      case 'buy': return this.onBuy(p, msg.shop, msg.item);
      case 'use': return this.onUse(p, msg.slot, msg.warp);
      case 'enter': return this.onEnter(p, msg.vid);
      case 'exit': return this.onExit(p, msg);
      case 'catch': return this.onCatch(p, t);
      case 'cheer': return this.onCheer(p, msg.target, t);
      case 'hide': return this.onHide(p, msg.id, t);
      case 'unhide': return this.onUnhide(p);
      case 'smash': return this.onSmash(p, msg.id, t);
      case 'emote': return this.onEmote(p, msg.e, t);
      case 'say': return this.onSay(p, msg.i, t);
    }
  }

  maxSpeed(p, t) {
    if (p.veh) return C.vehicles[this.vehicles.get(p.veh).type].max * 1.2;
    let s = (p.stamina > 0 ? C.runSpeed : C.walkSpeed * 1.1) * (p.role === 'hunter' ? C.hunterSpeedMul : 1);
    if ((p.fx.speed || 0) > t) s *= C.speedBoostMul;
    return s * 1.15;
  }

  onState(p, m, t) {
    if (this.phase !== 'play' || !p.alive || p.hide !== null) { p.lastT = t; return; }
    const x = +m.x, z = +m.z, y = +m.y || 0, ry = +m.ry || 0;
    if (!isFinite(x) || !isFinite(z)) return;
    const dt = Math.min(1.5, Math.max(0.03, t - p.lastT));
    const d = Math.sqrt((x - p.x) ** 2 + (z - p.z) ** 2);
    const allowed = this.maxSpeed(p, t) * dt + 1.5;
    let bad = d > allowed || !this.world.inBounds(x, z) || !isFinite(y);
    // 高さ：近くの一番高い面＋トランポリン分まで
    if (y > Math.min(C.maxHeight, this.world.maxTopNear(x, z, 4) + 8)) bad = true;
    if (!p.veh && this.world.insideSolid(x, z, 0.3, Math.max(0, y))) bad = true;
    if (p.veh) {
      const vt = C.vehicles[this.vehicles.get(p.veh).type];
      if (vt.water ? !this.world.isWaterBody(x, z) && !this.world.isWaterBody(p.x, p.z) && d > 1 : this.world.insideSolid(x, z, 0.5, Math.max(0, y))) bad = true;
    }
    p.lastT = t;
    if (bad) { this.send(p, { type: 'fix', x: p.x, y: p.y, z: p.z }); return; }
    // サーバー側のスタミナ（徒歩でダッシュ速度なら減る）
    const sp = d / dt;
    if (!p.veh) {
      if (sp > C.walkSpeed * 1.25) p.stamina = Math.max(0, p.stamina - C.staminaDrain * dt * 0.85);
      else p.stamina = Math.min(C.staminaMax + 20, p.stamina + C.staminaRegen * dt);
    }
    p.stats.dist += d;
    p.x = x; p.z = z; p.y = Math.max(-2, Math.min(C.maxHeight, y)); p.ry = ry; p.run = !!m.run; p.climb = !!m.climb;
    if (p.veh) { const v = this.vehicles.get(p.veh); v.x = x; v.z = z; v.y = y; v.ry = ry; v.speed = +m.vs || 0; }
  }

  onPickup(p, id) {
    if (this.phase !== 'play' || !p.alive) return;
    const m = this.money.get(id);
    if (!m) return;
    const reach = C.pickupRange + (p.veh ? 2.5 : 0) + 0.6;
    if (dist2(p, m) > reach * reach || Math.abs(p.y - (m.y || 0)) > (this.IN ? 2 : 3)) return;
    this.money.delete(id);
    p.hc += m.v; p.stats.picked += m.v;
    this.broadcast({ type: 'm-', id, by: p.id });
    this.sendMe(p);
  }

  onBuy(p, shopId, itemId) {
    if (this.phase !== 'play' || !p.alive) return;
    const s = this.shops.find(q => q.id === shopId);
    const it = C.items[itemId];
    const fail = (msg) => this.send(p, { type: 'buyfail', msg });
    if (!s || !it) return fail('買えません');
    if (dist2(p, s) > (C.shopRange + 3) ** 2 || Math.abs(p.y - (s.y || 0)) > 3) return fail('交換所から離れています');
    if (!it.roles.includes(p.role)) return fail('この役割では買えません');
    if (p.inv.length >= C.inventoryMax) return fail(`アイテムは${C.inventoryMax}個までです`);
    if (p.hc < it.price) return fail('HCが足りません');
    p.hc -= it.price;
    p.inv.push(itemId);
    p.stats.bought.push(itemId);
    this.sendMe(p);
    this.send(p, { type: 'bought', item: itemId });
  }

  onUse(p, slot, warpId) {
    if (this.phase !== 'play' || !p.alive) return;
    const itemId = p.inv[slot];
    if (!itemId) return;
    const it = C.items[itemId], t = now();
    if (itemId === 'shield') { this.send(p, { type: 'ev', kind: 'self', text: 'シールドは持っているだけで自動で発動します' }); return; }
    if (itemId === 'warp') {
      const w = this.world.warps.find(q => q.id === warpId);
      if (!w) return;
      if (p.veh) this.onExit(p, {});
      const o = this.IN ? 1.2 : 3;
      p.x = w.x + o; p.z = w.z + o; p.y = w.y || 0; p.lastT = t;
      this.send(p, { type: 'fix', x: p.x, y: p.y, z: p.z, warp: true });
    }
    p.inv.splice(slot, 1);
    p.stats.used.push(itemId);
    if (it.dur) p.fx[itemId] = t + it.dur;
    if (itemId === 'stamina' || itemId === 'stamina_h') { p.stamina = C.staminaMax; this.send(p, { type: 'stamina', v: C.staminaMax }); }
    if (itemId === 'smoke') {
      const s = { x: p.x, z: p.z, until: t + it.dur, r: C.smokeRadius };
      this.smokes.push(s);
      this.broadcast({ type: 'smoke', ...s });
    }
    if (itemId === 'scanner') this.sendHunterMap(p, true);
    this.sendMe(p);
  }

  onEnter(p, vid) {
    if (this.phase !== 'play' || !p.alive || p.veh || p.hide !== null) return;
    const v = this.vehicles.get(vid);
    if (!v || v.driver) return;
    const vt0 = C.vehicles[v.type];
    if (vt0.role && vt0.role !== p.role) { this.send(p, { type: 'ev', kind: 'self', text: `${vt0.name}は鬼しか乗れません` }); return; }
    const r = C.vehicles[v.type].len / 2 + 3;
    if (dist2(p, v) > r * r) return;
    v.driver = p.id; p.veh = vid;
    p.x = v.x; p.z = v.z; p.y = v.y || 0;
    this.broadcast({ type: 'veh', vid, driver: p.id, x: v.x, z: v.z, ry: v.ry });
    this.sendMe(p);
  }

  onExit(p, m) {
    if (!p.veh) return;
    const v = this.vehicles.get(p.veh);
    v.driver = null; v.speed = 0;
    p.veh = null;
    // 降りる位置：車の横の空いた所
    const side = { x: v.x + Math.cos(v.ry) * (C.vehicles[v.type].wid / 2 + 1.2), z: v.z - Math.sin(v.ry) * (C.vehicles[v.type].wid / 2 + 1.2) };
    const vy = this.IN ? (v.y || 0) : 0; v.y = vy;
    const c = this.world.collide(side.x, side.z, C.playerRadius, vy);
    p.x = c.x; p.z = c.z; p.y = this.world.groundAt(c.x, c.z, vy + 0.5);
    this.broadcast({ type: 'veh', vid: v.id, driver: null, x: v.x, z: v.z, ry: v.ry, y: v.y || 0 });
    this.send(p, { type: 'fix', x: p.x, y: p.y, z: p.z, exit: true });
    this.sendMe(p);
  }

  onCatch(h, t) {
    if (this.phase !== 'play' || h.role !== 'hunter' || t < h.catchReady) return;
    let best = null, bd = 1e9;
    for (const q of this.players.values()) {
      if (q.role !== 'runner' || !q.alive) continue;
      const bonus = q.veh ? C.vehicles[this.vehicles.get(q.veh).type].catchBonus : 0;
      const hb = h.veh ? C.vehicles[this.vehicles.get(h.veh).type].catchBonus : 0;
      const reach = C.catchRange + bonus + hb + C.catchLagTolerance;
      const d = Math.sqrt(dist2(h, q));
      if (Math.abs((h.y || 0) - (q.y || 0)) > 2.2) continue;   // 屋根の上と下では届かない
      if (d <= reach && d < bd) { best = q; bd = d; }
    }
    if (!best) { h.catchReady = t + C.catchMissCooldown; this.sendMe(h); this.send(h, { type: 'ev', kind: 'self', text: '届かなかった…' }); return; }
    h.catchReady = t + C.catchCooldown;
    if (best.invuln > t) { this.sendMe(h); return; }
    const si = best.inv.indexOf('shield');
    if (si >= 0) {
      best.inv.splice(si, 1);
      best.stats.used.push('shield');
      best.invuln = t + C.shieldInvuln;
      this.announce(`${best.name} がシールドで捕獲を防いだ！`, 'shield', { id: best.id, by: h.id });
      this.sendMe(best); this.sendMe(h);
      return;
    }
    this.capture(best, h);
    this.sendMe(h);
  }

  capture(q, h) {
    const wasHidden = q.hide !== null;
    if (wasHidden) this.onUnhide(q, true);
    q.alive = false;
    if (q.veh) this.onExit(q, {});
    h.stats.catches++;
    this.broadcast({ type: 'caught', id: q.id, by: h.id, x: q.x, z: q.z });
    this.sendMe(q);
    const left = [...this.players.values()].filter(p => p.role === 'runner' && p.alive).length;
    this.announce(wasHidden ? `${h.name} が隠れていた ${q.name} を見つけた！ 残り逃走者 ${left}人` : `${h.name} が ${q.name} を捕まえた！ 残り逃走者 ${left}人`, 'catch');
    if (left === 0) this.finish('hunter');
  }

  onCheer(p, target, t) {
    if (p.alive || p.role !== 'runner' || t < p.cheerReady) return;
    const q = this.players.get(target);
    if (!q || !q.alive || q.role !== 'runner') return;
    p.cheerReady = t + C.cheerCooldown;
    q.stamina = Math.min(C.staminaMax + 20, q.stamina + C.cheerStamina);
    this.send(q, { type: 'cheer', from: p.name, add: C.cheerStamina });
    this.send(p, { type: 'ev', kind: 'self', text: `${q.name} を応援した！` });
  }

  // ---------- 隠れる ----------
  onHide(p, id, t) {
    if (this.phase !== 'play' || !p.alive || p.role !== 'runner' || p.veh || p.hide !== null) return;
    const h = this.world.hides[id];
    if (!h || this.hideBy.has(id)) { this.send(p, { type: 'ev', kind: 'self', text: 'そこはもう誰かが隠れている' }); return; }
    if (dist2(p, h) > 2.6 * 2.6 || Math.abs(p.y - (h.y || 0)) > 1) return;
    this.hideBy.set(id, p.id);
    p.hide = id; p.hideAt = t; p.x = h.x; p.z = h.z; p.y = h.y || 0;
    this.broadcast({ type: 'hidden', id: p.id, spot: id, on: true });
    this.sendMe(p);
  }
  onUnhide(p, silent) {
    if (p.hide === null) return;
    const h = this.world.hides[p.hide];
    this.hideBy.delete(p.hide);
    p.hide = null;
    const hy = h.y || 0;
    const c = this.world.collide(h.x + Math.sin(h.ry) * 1.0, h.z + Math.cos(h.ry) * 1.0, C.playerRadius, hy);
    p.x = c.x; p.z = c.z; p.y = hy; p.lastT = now();
    this.broadcast({ type: 'hidden', id: p.id, spot: h.id, on: false });
    if (!silent) this.send(p, { type: 'fix', x: p.x, y: hy, z: p.z, unhide: true });
    this.sendMe(p);
  }

  // ---------- 木箱 ----------
  onSmash(p, id, t) {
    if (this.phase !== 'play' || !p.alive) return;
    const c = this.crates.get(id);
    if (!c || !c.on) return;
    const r = p.veh ? 4 : 2.4;
    if (dist2(p, c) > r * r || Math.abs(p.y - (c.y || 0)) > 2) return;
    c.on = false; c.back = t + C.crateRespawnSec;
    let tot = 0; for (const x of C.crateRewards) tot += x.w;
    let k = R() * tot, hc = 0; for (const x of C.crateRewards) { k -= x.w; if (k <= 0) { hc = x.hc; break; } }
    p.hc += hc; p.stats.picked += hc;
    this.broadcast({ type: 'crate', id, on: false, by: p.id, hc });
    if (hc) this.sendMe(p);
  }

  // ---------- エモート・定型文 ----------
  onEmote(p, e, t) {
    if (t < p.emoteReady || !EMOTES.some(x => x.id === e)) return;
    p.emoteReady = t + C.emoteCooldown;
    const msg = JSON.stringify({ type: 'emote', id: p.id, e });
    const vr2 = C.viewRange * C.viewRange;
    for (const q of this.players.values()) if (q === p || !q.alive || dist2(p, q) < vr2) this.send(q, msg);
  }
  onSay(p, i, t) {
    if (t < p.chatReady || !(i >= 0 && i < PHRASES.length)) return;
    p.chatReady = t + C.chatCooldown;
    const vr2 = C.viewRange * C.viewRange;
    for (const q of this.players.values()) {
      const near = dist2(p, q) < vr2 && p.alive && p.hide === null;
      if (q === p || q.role === p.role || near) this.send(q, { type: 'say', id: p.id, i: i | 0, team: q.role === p.role, near });
    }
  }

  // ---------- 位置情報 ----------
  hiddenBySmoke(q, t) {
    for (const s of this.smokes) if (s.until > t && dist2(q, s) < s.r * s.r) return true;
    return false;
  }
  sendHunterMap(h, force) {
    const t = now();
    const live = (h.fx.scanner || 0) > t;
    const blips = [];
    for (const q of this.players.values()) {
      if (q.role !== 'runner' || !q.alive) continue;
      if (this.hiddenBySmoke(q, t)) continue;
      blips.push([q.id, Math.round(q.x), Math.round(q.z), Math.round(q.y * 10) / 10]);
    }
    this.send(h, { type: 'map', blips, live, next: this.lastPing + C.hunterPingSec, force: !!force });
  }

  // ---------- 毎フレーム ----------
  tick(dt) {
    const t = now();
    if (this.phase === 'countdown' && t >= this.playStart) { this.phase = 'play'; this.announce('試合開始！', 'start'); for (const p of this.players.values()) p.lastT = t; }
    if (this.phase === 'play') {
      for (const p of this.players.values()) if (p.bot || !(p.conn && p.conn.open)) this.botThink(p, dt, t);
      // お金の補充
      this.moneyTimer += dt;
      if (this.moneyTimer > C.moneyRespawnSec && this.money.size < this.cfg.money) {
        this.moneyTimer = 0;
        const m = this.spawnMoney();
        this.broadcast({ type: 'm+', items: [[m.id, m.t, Math.round(m.x * 10) / 10, Math.round(m.z * 10) / 10, Math.round((m.y || 0) * 10) / 10]] });
      }
      // 鬼のミニマップ
      if (t - this.lastPing >= C.hunterPingSec) {
        this.lastPing = t;
        for (const p of this.players.values()) if (p.role === 'hunter') this.sendHunterMap(p);
      } else if (Math.floor(t * 4) !== Math.floor((t - dt) * 4)) {
        for (const p of this.players.values()) if (p.role === 'hunter' && (p.fx.scanner || 0) > t) this.sendHunterMap(p);
      }
      // レーダー（逃走者）・鬼の位置公開イベント
      if (Math.floor(t * 2) !== Math.floor((t - dt) * 2)) {
        const hunters = [...this.players.values()].filter(p => p.role === 'hunter');
        for (const p of this.players.values()) {
          if (p.role !== 'runner' || !p.alive) continue;
          if ((p.fx.radar || 0) > t) {
            let bd = 1e9; for (const h of hunters) bd = Math.min(bd, Math.sqrt(dist2(p, h)));
            this.send(p, { type: 'radar', d: Math.round(bd) });
          }
          if (this.revealUntil > t) this.send(p, { type: 'reveal', h: hunters.map(h => [h.id, Math.round(h.x), Math.round(h.z), Math.round(h.y * 10) / 10]) });
        }
      }
      for (const [id, c] of this.crates) if (!c.on && t >= c.back) { c.on = true; this.broadcast({ type: 'crate', id, on: true }); }
      for (const p of this.players.values()) if (p.hide !== null && t - p.hideAt > C.hideMaxSec) { this.onUnhide(p); this.send(p, { type: 'ev', kind: 'self', text: '長く隠れすぎて、外に出てしまった！' }); }
      this.smokes = this.smokes.filter(s => s.until > t);
      this.marks = this.marks.filter(m => m.until > t);
      // 期限つき交換所
      const before = this.shops.length;
      this.shops = this.shops.filter(s => !s.until || s.until > t);
      if (this.shops.length !== before) this.broadcast({ type: 'shops', shops: this.shops });
      if (t >= this.nextEvent) this.randomEvent(t);
      if (t >= this.endsAt) this.finish('runner');
    }
    if (this.phase === 'countdown' || this.phase === 'play') this.sendSnapshots(t);
  }

  sendSnapshots(t) {
    const all = [...this.players.values()];
    const moving = [...this.vehicles.values()].filter(v => v.driver);
    for (const r of all) {
      if (!r.conn || !r.conn.open) continue;
      const spect = !r.alive;
      const p = [], vv = [];
      const vr2 = C.viewRange * C.viewRange;
      for (const q of all) {
        if (q.id === r.id && r.alive) continue;
        if (q.hide !== null && q.id !== r.id) continue;   // 隠れている人は誰にも見えない
        if (!spect && dist2(r, q) > vr2) continue;
        const flags = (q.run ? 1 : 0) | (q.alive ? 0 : 2) | (q.invuln > t ? 4 : 0) | (this.world.isWater(q.x, q.z) && !q.veh && q.y < 0.3 ? 8 : 0) | (q.climb ? 16 : 0);
        p.push([q.id, Math.round(q.x * 100) / 100, Math.round(q.y * 100) / 100, Math.round(q.z * 100) / 100, Math.round(q.ry * 100) / 100, q.veh || 0, flags]);
      }
      for (const v of moving) {
        if (v.driver === r.id) continue;
        if (!spect && dist2(r, v) > vr2) continue;
        const dr = this.players.get(v.driver);
        vv.push([v.id, Math.round(v.x * 100) / 100, Math.round(v.z * 100) / 100, Math.round(v.ry * 100) / 100, dr ? Math.round(dr.y * 100) / 100 : (v.y || 0)]);
      }
      this.send(r, { type: 'snap', t, p, v: vv, left: Math.max(0, Math.round(this.endsAt - t)) });
    }
  }

  randomEvent(t) {
    const [a, b] = C.eventEverySec;
    this.nextEvent = t + a + R() * (b - a);
    const kinds = ['chest', 'rush', 'reveal', 'popup'];
    const k = kinds[Math.floor(R() * kinds.length)];
    if (k === 'chest') {
      const p = randomOpenPoint(R, this.world);
      const id = this.nextMoneyId++;
      const m = { id, t: 'chest', v: 2000, x: p.x, z: p.z, y: p.y || 0 };
      this.money.set(id, m);
      const place = this.IN ? this.world.placeName(p.x, p.z, m.y) : this.world.districtAt(p.x, p.z).name;
      this.marks.push({ kind: 'chest', x: p.x, z: p.z, y: m.y, until: t + 90, id });
      this.broadcast({ type: 'm+', items: [[id, 'chest', Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10, m.y]] });
      this.announce(`特別宝箱が ${place} に出現！（マップに表示）`, 'event', { marks: this.marks });
    } else if (k === 'rush' && this.IN) {
      // 建物の中：ある階・場所のまわりにお金
      const c = this.world.spawnPoint(R), items = [];
      for (let n = 0; n < 40 && items.length < 18; n++) {
        const q = this.world.spawnPoint(R);
        if (Math.abs(q.y - c.y) > 0.5 || dist2(q, c) > 25 * 25) continue;
        const m = this.spawnMoney(q);
        items.push([m.id, m.t, Math.round(m.x * 10) / 10, Math.round(m.z * 10) / 10, m.y]);
      }
      this.marks.push({ kind: 'rush', x: c.x, z: c.z, y: c.y, until: t + 60 });
      this.broadcast({ type: 'm+', items });
      this.announce(`ゴールドラッシュ！ ${this.world.placeName(c.x, c.z, c.y)} のあたりにお金が大量発生`, 'event', { marks: this.marks });
    } else if (k === 'rush') {
      const ds = DISTRICTS.filter(x => x.id !== 'central'); const d = ds[Math.floor(R() * ds.length)];
      const c = districtCenter(d);
      const items = [];
      for (let n = 0; n < 30; n++) {
        let p = null;
        for (let tt = 0; tt < 30; tt++) {
          const q = { x: c.x + (R() - 0.5) * 700, z: c.z + (R() - 0.5) * 700 };
          if (!this.world.isWater(q.x, q.z) && !this.world.collide(q.x, q.z, 1).hit) { p = q; break; }
        }
        if (!p) continue;
        const m = this.spawnMoney(p);
        items.push([m.id, m.t, Math.round(m.x * 10) / 10, Math.round(m.z * 10) / 10, Math.round((m.y || 0) * 10) / 10]);
      }
      this.marks.push({ kind: 'rush', x: c.x, z: c.z, until: t + 60 });
      this.broadcast({ type: 'm+', items });
      this.announce(`ゴールドラッシュ！ ${d.name} にお金が大量発生`, 'event', { marks: this.marks });
    } else if (k === 'reveal') {
      this.revealUntil = t + 15;
      this.announce('鬼の位置が15秒間 逃走者のマップに公開！', 'event', { marks: this.marks });
    } else {
      const s = this.randomShop('pop' + Math.floor(t), '出張交換所', 120);
      this.shops.push(s);
      this.marks.push({ kind: 'shop', x: s.x, z: s.z, y: s.y || 0, until: t + 120 });
      this.broadcast({ type: 'shops', shops: this.shops });
      this.announce('出張交換所が2分間だけ出現！（マップに表示）', 'event', { marks: this.marks });
    }
  }

  finish(winner) {
    if (this.phase === 'result') return;
    this.phase = 'result';
    const players = [...this.players.values()];
    const result = {
      type: 'end', winner,
      caught: players.filter(p => p.role === 'runner' && !p.alive).length,
      survivors: players.filter(p => p.role === 'runner' && p.alive).length,
      players: players.map(p => ({
        id: p.id, name: p.name, role: p.role, alive: p.alive, bot: p.bot,
        picked: p.stats.picked, bought: p.stats.bought, used: p.stats.used,
        dist: Math.round(p.stats.dist), catches: p.stats.catches,
      })),
      backAt: now() + C.resultSec,
    };
    this.broadcast(result);
    this.resultEnd = now() + C.resultSec;
  }

  // ---------- ボット（人数を埋める・通信が切れた人の代わり） ----------
  // ボット用の距離（建物の中では階が違うと遠い扱い）
  bd(a, b) { return Math.sqrt(dist2(a, b) + (this.IN ? (((a.y || 0) - (b.y || 0)) * 5) ** 2 : 0)); }

  botThink(p, dt, t) {
    if (!p.alive) return;
    if (p.veh) this.onExit(p, {});
    const ai = p.ai;
    ai.think -= dt;
    const others = [...this.players.values()];
    // 隠れている時：鬼が離れるか時間が来たら出る
    if (p.hide !== null) {
      let td = 1e9; for (const h of others) if (h.role === 'hunter') td = Math.min(td, Math.sqrt(dist2(p, h)));
      if (t > ai.hideUntil || td > 70) this.onUnhide(p);
      return;
    }
    // はしごを登っている途中
    if (ai.climb) {
      const l = ai.climb;
      p.y += C.climbSpeed * dt; p.climb = true;
      if (p.y >= l.top) { p.y = l.top + 0.05; p.x = l.x - l.nx * 1.1; p.z = l.z - l.nz * 1.1; ai.climb = null; p.climb = false; ai.node = null; }
      return;
    }
    p.climb = false;
    let speed = C.walkSpeed, run = false;
    if (p.role === 'runner') {
      let th = null, td = 1e9;
      for (const h of others) if (h.role === 'hunter') { const d = this.bd(p, h); if (d < td) { td = d; th = h; } }
      // 鬼が近い時、すぐそばに空いた隠れ場所があればときどき隠れる
      if (th && td < 35 && td > (this.IN ? 8 : 12) && (this.IN || p.y < 0.5) && ai.hideCheck !== Math.floor(t)) {
        ai.hideCheck = Math.floor(t);
        if (R() < (this.IN ? 0.12 : 0.25)) for (const h of this.world.points(p.x, p.z, 'hide')) {
          if (!this.hideBy.has(h.id) && dist2(p, h) < 2.3 * 2.3 && Math.abs(p.y - (h.y || 0)) < 1) { ai.hideUntil = t + 12 + R() * 15; this.onHide(p, h.id, t); return; }
        }
      }
      // 隠れ場所に着いたら隠れる
      if (ai.goal && ai.goal.hide !== undefined && dist2(p, ai.goal) < 1.5 * 1.5 && !this.hideBy.has(ai.goal.hide)) { ai.hideUntil = t + 12 + R() * 15; const id = ai.goal.hide; ai.goal = null; this.onHide(p, id, t); return; }
      if (th && td < (this.IN ? 40 : 55)) {
        if ((ai.think <= 0 && ai.goal?.hide === undefined) || ai.mode !== 'flee') {
          const ang = Math.atan2(p.z - th.z, p.x - th.x) + (R() - 0.5) * 0.8;
          ai.goal = this.IN ? this.fleeGoal(p, th) : { x: p.x + Math.cos(ang) * 260, z: p.z + Math.sin(ang) * 260 };
          // 近くの隠れ場所へ向かうこともある
          if (R() < (this.IN ? 0.3 : 0.5)) {
            let bh = null, bd = (this.IN ? 22 : 40) ** 2;
            const inHouse = this.IN ? null : this.world.houseAt(p.x, p.z, p.y);
            for (const h of this.world.points(p.x, p.z, 'hide')) {
              // 家の中のクローゼットは、その家の中にいる時だけ（壁の向こうへは行けない）
              if (h.kind === 'closet' && !(inHouse && this.world.houseAt(h.x + Math.sin(h.ry), h.z + Math.cos(h.ry), 0) === inHouse)) continue;
              if (this.IN && Math.abs((h.y || 0) - p.y) > 1) continue;   // 同じ階だけ
              const d = dist2(p, h); if (!this.hideBy.has(h.id) && d < bd && dist2(th, h) > d) { bd = d; bh = h; }
            }
            if (bh) ai.goal = { x: bh.x + Math.sin(bh.ry) * 1.2, z: bh.z + Math.cos(bh.ry) * 1.2, y: bh.y || 0, hide: bh.id };
          }
          ai.mode = 'flee'; ai.think = 2.5; ai.node = null;
        }
        run = td < (this.IN ? 30 : 28);
      } else {
        if (ai.think <= 0 || !ai.goal) {
          let bm = null, bd = (this.IN ? 45 : 160) ** 2;
          for (const m of this.money.values()) { const d = this.bd(p, m) ** 2; if (d < bd) { bd = d; bm = m; } }
          ai.goal = bm ? { x: bm.x, z: bm.z, y: bm.y || 0, money: bm.id } : randomRoadPoint(R, this.world);
          ai.mode = 'loot'; ai.think = 6; ai.node = null;
          if (R() < 0.04) this.onEmote(p, ['wave', 'dance', 'cheer'][Math.floor(R() * 3)], t);
        }
      }
      for (const m of this.money.values()) if (dist2(p, m) < C.pickupRange * C.pickupRange && Math.abs(p.y - (m.y || 0)) < 1.6) { this.onPickup(p, m.id); break; }
      for (const c of this.world.points(p.x, p.z, 'crate')) if (dist2(p, c) < 2 * 2 && Math.abs(p.y - (c.y || 0)) < 1.6 && this.crates.get(c.id).on) { this.onSmash(p, c.id, t); break; }
    } else {
      speed *= C.hunterSpeedMul;
      let tgt = null, td = 1e9;
      for (const q of others) {
        if (q.role !== 'runner' || !q.alive || q.hide !== null) continue;
        const d = this.bd(p, q);
        if (d < (this.IN ? 45 : 60) && d < td) { td = d; tgt = q; }
      }
      // 建物の中：壁の向こうは見えない（すぐ近く・追いかけ中で見失ったばかりは別）
      // 建物の中：同じ相手を長く追いすぎたら、しばらく別の所を探す
      if (this.IN && tgt) {
        if (ai.chaseId !== tgt.id) { ai.chaseId = tgt.id; ai.chaseT = t; }
        if (t - ai.chaseT > 18) { ai.ignore = tgt.id; ai.ignoreUntil = t + 10; ai.chaseId = null; }
        if (ai.ignore === tgt.id && t < ai.ignoreUntil && td > 4) { tgt = null; if (ai.mode === 'chase') { ai.mode = 'hunt'; ai.goal = this.world.spawnPoint(R); ai.think = 8; } }
      }
      if (this.IN && tgt && td > 6) {
        if (t > (ai.seeT || 0) || ai.seeId !== tgt.id) { ai.seeT = t + 0.3; ai.seeId = tgt.id; ai.see = Math.abs(tgt.y - p.y) < 1.2 && this.world.clear(p, tgt, p.y); if (ai.see) ai.lastSeen = t; }
        if (!ai.see && t - (ai.lastSeen || 0) > 1.5) {
          if (ai.mode === 'chase') { ai.mode = 'hunt'; ai.goal = { x: tgt.x, z: tgt.z, y: tgt.y }; ai.think = 6; }   // 最後に見た場所へ
          tgt = null;
        }
      }
      // 隠れ場所の近くを探す（ミニマップの点が隠れ場所の近くなら開けてみる）
      if (!tgt) {
        for (const q of others) if (q.role === 'runner' && q.alive && q.hide !== null && (this.IN ? this.bd(p, q) < 9 && R() < (ai.chaseId === q.id && t - (ai.lastSeen || 0) < 6 ? 0.5 : 0.03) * dt : dist2(p, q) < 30 * 30 && R() < 0.5 * dt)) { ai.goal = { x: q.x, z: q.z, y: q.y, search: q.id }; ai.mode = 'search'; ai.node = null; ai.think = 8; }
        if (ai.goal?.search) { const q = this.players.get(ai.goal.search); if (q && q.alive && this.bd(p, q) < 2.6 && t >= p.catchReady) this.onCatch(p, t); }
      }
      if (tgt) {
        ai.goal = { x: tgt.x, z: tgt.z, y: tgt.y }; ai.mode = 'chase'; ai.node = null;
        run = true;
        // 相手が屋根の上：近くのはしごへ
        if (!this.IN && tgt.y > p.y + 1.6 && td < 40) {
          let bl = null, bd = 1e9;
          for (const l of this.world.points(tgt.x, tgt.z, 'ladder')) {
            if (Math.abs(l.top - tgt.y) > 3.5) continue;
            const d = dist2(l, tgt) + dist2(l, p) * 0.5; if (d < bd) { bd = d; bl = l; }
          }
          if (bl) {
            ai.goal = { x: bl.x, z: bl.z };
            if (dist2(p, bl) < 0.9 * 0.9) { ai.climb = bl; p.x = bl.x; p.z = bl.z; return; }
          }
        }
        if (td < C.catchRange + 0.1 && Math.abs(tgt.y - p.y) < 2 && t >= p.catchReady) { this.onCatch(p, t); if (!tgt.alive && R() < 0.5) this.onEmote(p, 'taunt', t); }
      } else if (ai.mode !== 'search' && (ai.think <= 0 || !ai.goal)) {
        let bq = null, bd = 1e12;
        ai.visited = ai.visited || {};
        for (const q of others) if (q.role === 'runner' && q.alive && !this.hiddenBySmoke(q, t)) {
          // 建物の中：さっき見に行った相手はしばらく後回し（同じ所に張りつかない）
          const d = this.bd(p, q) + (this.IN && t - (ai.visited[q.id] || -99) < 25 ? 500 : 0) + (this.IN ? R() * 30 : 0);
          if (d < bd) { bd = d; bq = q; }
        }
        ai.goal = bq ? { x: bq.x, z: bq.z, y: bq.y, hunt: bq.id } : randomRoadPoint(R, this.world);
        ai.mode = 'hunt'; ai.think = C.hunterPingSec; ai.node = null;
      } else if (ai.mode === 'search' && ai.think <= 0) { ai.mode = 'hunt'; ai.goal = null; }
      if (!tgt) { if (p.stamina > 70) ai.burst = true; if (p.stamina < 25) ai.burst = false; run = !!ai.burst; }
    }
    if (run && (p.stamina > 5 || (p.role === 'hunter' && ai.mode === 'chase' && p.stamina > 0))) { speed = C.runSpeed * (p.role === 'hunter' ? C.hunterSpeedMul * (this.IN ? 0.9 : 1) : 1) * 0.95; p.stamina -= C.staminaDrain * dt; }
    else { p.stamina = Math.min(C.staminaMax, p.stamina + C.staminaRegen * dt); run = false; }
    if ((p.fx.speed || 0) > t) speed *= C.speedBoostMul;

    // 移動：近ければ直進、遠ければ道路の交差点をたどる
    const g = ai.goal; if (!g) return;
    const gd = Math.sqrt(dist2(p, g));
    let tx = g.x, tz = g.z;
    if (this.IN) {
      const r = this.indoorStep(p, g, ai, t);
      if (r === 'climb') return;
      if (r) { tx = r.x; tz = r.z; }
      else if (gd < 1.5 && Math.abs((g.y ?? p.y) - p.y) < 1.2) { ai.think = 0; if (g.hunt) (ai.visited = ai.visited || {})[g.hunt] = t; if (!g.hide && !g.search) ai.goal = null; return; }
    } else if (gd > 45 && p.y < 0.5) {
      if (!ai.node || dist2(p, ai.node) < 9) ai.node = this.nextNode(p, g);
      tx = ai.node.x; tz = ai.node.z;
    }
    const dx = tx - p.x, dz = tz - p.z, dl = Math.sqrt(dx * dx + dz * dz);
    if (dl < 0.5) { if (gd < 2) ai.think = 0; return; }
    const step = Math.min(dl, speed * dt);
    let nx = p.x + dx / dl * step, nz = p.z + dz / dl * step;
    const c = this.world.collide(nx, nz, C.playerRadius, p.y);
    if (this.world.isWater(c.x, c.z)) { ai.node = null; ai.think = 0; ai.goal = randomRoadPoint(R, this.world); return; }
    const moved = Math.sqrt((c.x - p.x) ** 2 + (c.z - p.z) ** 2);
    if (moved < step * 0.2) { ai.stuck = (ai.stuck || 0) + dt; if (ai.stuck > 1) { ai.node = null; ai.ni = null; ai.gn = null; ai.goal = randomRoadPoint(R, this.world); ai.stuck = 0; } }
    else ai.stuck = 0;
    p.stats.dist += moved;
    p.x = c.x; p.z = c.z; p.ry = Math.atan2(dx, dz); p.run = run;
    p.y = this.world.groundAt(p.x, p.z, p.y);   // 段差・屋根の上を歩く（落ちる時は一気に）
  }

  // 建物の中の道順：同じ階で見通せれば直進、だめなら道順の点をたどる（階段・はしご）
  indoorStep(p, g, ai, t) {
    const W = this.world;
    const gy = g.y ?? p.y;
    if (Math.abs(gy - p.y) < 1.2) {
      if (t > (ai.losT || 0) || ai.losG !== g) { ai.losT = t + 0.4; ai.losG = g; ai.los = dist2(p, g) < 2.25 || W.clear(p, g, p.y); }
      if (ai.los) { ai.ni = null; return null; }
    }
    if (ai.gn == null || !ai.gref || (ai.gref.g !== g && (dist2(ai.gref, g) > 9 || Math.abs(ai.gref.y - gy) > 1))) {
      ai.gn = W.nearNode(g.x, g.z, gy); ai.gref = { x: g.x, z: g.z, y: gy, g }; ai.ni = null;
    }
    ai.gref.g = g;
    if (ai.ni == null) ai.ni = W.nearNode(p.x, p.z, p.y);
    let q = W.nav[ai.ni];
    if (Math.abs(q.y - p.y) > W.floorH + 0.5) { ai.ni = W.nearNode(p.x, p.z, p.y); q = W.nav[ai.ni]; }
    if (dist2(p, q) < 0.8 * 0.8 && Math.abs(q.y - p.y) < 1.2) {
      if (ai.ni === ai.gn) { ai.los = true; ai.losT = t + 1; ai.losG = g; return null; }
      const nx = W.navNext[ai.ni][ai.gn];
      if (nx < 0) { ai.goal = null; ai.think = 0; ai.gn = null; return null; }
      const nq = W.nav[nx];
      if (nq.y - p.y > 2.5) {          // はしごを登る
        let bl = null, bd = 9;
        for (const l of W.points(p.x, p.z, 'ladder')) { const d = dist2(l, p); if (d < bd && Math.abs((l.base || 0) - p.y) < 1) { bd = d; bl = l; } }
        ai.ni = nx;
        if (bl) { ai.climb = bl; p.x = bl.x; p.z = bl.z; return 'climb'; }
      } else if (p.y - nq.y > 2.5) {   // はしごを降りる
        p.x = nq.x; p.z = nq.z; p.y = nq.y; ai.ni = nx; return 'climb';
      }
      ai.ni = nx; q = nq;
    }
    return q;
  }
  // 建物の中で鬼から逃げる先：鬼からは遠く、自分からは近い道順の点
  fleeGoal(p, th) {
    const W = this.world, n = W.nav.length;
    const hn = W.nearNode(th.x, th.z, th.y), pn = W.nearNode(p.x, p.z, p.y);
    let best = null, bs = -1e9;
    for (let k = 0; k < 24; k++) {
      const i = Math.floor(R() * n), q = W.nav[i];
      if (q.dead) continue;
      const dh = W.navDist[hn][i], dp = W.navDist[pn][i];
      if (dh > 1e8 || dp > 1e8 || dp < 6) continue;
      const sc = dh - dp * 0.7 + (dh > dp + 8 ? 30 : 0);
      if (sc > bs) { bs = sc; best = q; }
    }
    return best ? { x: best.x, z: best.z, y: best.y } : W.spawnPoint(R);
  }

  nextNode(p, g) {
    const G = WORLD.grid, H = WORLD.half;
    const snap = (v) => Math.round((v + H) / G) * G - H;
    let cx = snap(p.x), cz = snap(p.z);
    // まず最寄りの交差点へ
    if ((p.x - cx) ** 2 + (p.z - cz) ** 2 > 16) {
      const onV = Math.abs(p.x - cx) < 8, onH = Math.abs(p.z - cz) < 8;
      // 道の途中：区間の両端のうち、目的地に近い方の交差点へ（引き返さない）
      const fl = (v) => Math.floor((v + H) / G) * G - H;
      if (onV) { const z0 = fl(p.z), z1 = z0 + G; return { x: cx, z: Math.abs(g.z - z0) < Math.abs(g.z - z1) ? z0 : z1 }; }
      if (onH) { const x0 = fl(p.x), x1 = x0 + G; return { x: Math.abs(g.x - x0) < Math.abs(g.x - x1) ? x0 : x1, z: cz }; }
      return { x: cx, z: cz };
    }
    const gx = snap(g.x), gz = snap(g.z);
    const opts = [];
    if (gx !== cx) opts.push({ x: cx + Math.sign(gx - cx) * G, z: cz, w: Math.abs(gx - cx) });
    if (gz !== cz) opts.push({ x: cx, z: cz + Math.sign(gz - cz) * G, w: Math.abs(gz - cz) });
    opts.sort((a, b) => b.w - a.w + (R() - 0.5) * 150);
    const ok = (n) => Math.abs(n.x) <= H && Math.abs(n.z) <= H && !this.world.isWater((n.x + cx) / 2, (n.z + cz) / 2) && !this.world.isWater(n.x, n.z);
    for (const o of opts) if (ok(o)) return o;
    const nb = [[G, 0], [-G, 0], [0, G], [0, -G]].map(([a, b]) => ({ x: cx + a, z: cz + b })).filter(ok);
    return nb[Math.floor(R() * nb.length)] || { x: cx, z: cz };
  }
}
