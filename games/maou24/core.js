// 数字の芯。DOM に触れない。種つき乱数で決定的。ブラウザでも node でも動く。
(function (root) {
'use strict';
const RATE = 1.10;                       // 1レベルごとの伸び
const MILE = [10, 25, 50, 100, 150, 200, 250, 300]; // 節目。届くと全能力2倍（覚醒）
const SEASONS = ['haru', 'natsu', 'aki', 'fuyu'];
// 防具は季節ごとに1系統。守れる型と、裏目に出る型がある
const ARMOR = {
  haru:  { name: '花あらしの衣', guard: 'curse', weak: 'fire' },
  natsu: { name: '陽炎のよろい', guard: 'fire',  weak: 'ice' },
  aki:   { name: '紅葉の大よろい', guard: 'blade', weak: 'curse' },
  fuyu:  { name: '霜夜のよろい', guard: 'ice',   weak: 'blade' },
};
const QUALITY = [['ふつうの', 1, 60], ['よい', 1.6, 25], ['すごい', 2.6, 10], ['伝説の', 5, 4], ['桁ちがいの', 12, 1]];
// 魔王は体力の帯が4本。帯ごとに桁が変わる
const BOSS = [
  { hp: 5e4,  def: 4.5e5, atk: 2.4e5,  type: 'blade', move: 'ふつうの攻撃' },
  { hp: 6e6,  def: 7e5,   atk: 1.2e6,  type: 'fire',  move: '劫火' },
  { hp: 8e8,  def: 3e7,   atk: 8.8e8,  type: 'ice',   move: '星の凍る夜' },
  { hp: 4e11, def: 8e9,   atk: 2.4e11, type: 'all',   move: '四季の終わり' }, // 4つの型を順に撃つ。次の型は1手前に見せる
];
const CYCLE = ['curse', 'fire', 'ice', 'blade'];
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mile = L => Math.pow(2, MILE.filter(m => L >= m).length);
const grow = L => Math.pow(RATE, L - 1) * mile(L);
const need = L => 10 * Math.pow(RATE, L - 1) * mile(L);
function newHero() { return { lv: 1, exp: 0, weapon: { lv: 1, q: 1, name: '木の枝' }, armors: {}, wear: null, kills: 0, deaths: 0 }; }
function stats(h) {
  const g = grow(h.lv), w = h.weapon, a = h.wear && h.armors[h.wear];
  return { hp: Math.floor(30 * g), atk: Math.floor(6 * g + 5 * grow(w.lv) * w.q), def: Math.floor(2 * g + (a ? 9 * grow(a.lv) * a.q : 0)) };
}
// 引き算の式。守りが上回れば 0。これが「24万が 0 になる」瞬間を作る
function hit(atk, def, type, wear) {
  const A = wear && ARMOR[wear]; let m = 1;
  if (A && A.guard === type) m = 0.25; else if (A && A.weak === type) m = 2;
  return Math.max(0, Math.floor(atk * m - def));
}
function enemyLevel(h, ring) { return Math.max(1, Math.round(h.lv + [-3, 0, 4, 9][ring])); }
function gain(h, e) { h.exp += e; let up = 0; while (h.exp >= need(h.lv)) { h.exp -= need(h.lv); h.lv++; up++; } return up; }
function pickQ(r) { let x = r() * 100; for (const q of QUALITY) { if ((x -= q[2]) < 0) return q; } return QUALITY[0]; }
function drop(h, lv, season, r) {
  if (r() > 0.22) return null;
  const q = pickQ(r), kind = r() < 0.45 ? 'weapon' : 'armor', it = { kind, season, lv, q: q[1], qname: q[0] };
  const old = kind === 'weapon' ? h.weapon : h.armors[season];
  it.better = !old || grow(lv) * it.q > grow(old.lv) * old.q;
  if (it.better) { if (kind === 'weapon') h.weapon = it; else { h.armors[season] = it; if (!h.wear) h.wear = season; } }
  return it;
}
// 野原の1匹。外側の輪ほど強く、経験値も多い
function kill(h, ring, season, r) {
  const lv = enemyLevel(h, ring); h.kills++;
  return { lv, up: gain(h, need(lv) * 0.28), item: drop(h, lv, season, r) };
}
// opt.swap=false で着替えなし。着替えは手番を使わない（1手に1回）
function bossFight(h0, opt = {}) {
  const h = { ...h0 }; let hp = stats(h).hp, turns = 0, potions = 3; const log = [];
  for (let b = 0; b < BOSS.length; b++) {
    const B = BOSS[b]; let bhp = B.hp, n = 0;
    while (bhp > 0) {
      if (++turns > 200) return { win: false, bar: b, turns, log, stuck: true };
      const type = B.type === 'all' ? CYCLE[n % 4] : B.type;
      if (opt.swap !== false) for (const k of Object.keys(h.armors)) { const w = h.wear, now = hit(B.atk, stats(h).def, type, w); h.wear = k; if (hit(B.atk, stats(h).def, type, k) >= now) h.wear = w; }
      const s = stats(h), dmg = Math.max(0, s.atk * 2 - B.def), got = hit(B.atk, s.def, type, h.wear);
      if (n++ === 0) log.push([b, dmg, got]);
      hp = Math.min(hp, s.hp);
      if (hp <= got && potions > 0 && got < s.hp) { potions--; hp = s.hp; } else bhp -= dmg;
      if (bhp > 0) { hp -= got; if (hp <= 0) return { win: false, bar: b, turns, log }; }
    }
  }
  return { win: true, bar: 4, turns, log };
}
function fmt(n) { // 日本語の桁。1億2,000万
  n = Math.floor(n); if (n < 1e4) return n.toLocaleString('en-US');
  const u = ['', '万', '億', '兆', '京', '垓']; let i = 0, x = n; while (x >= 1e4 && i < u.length - 1) { x /= 1e4; i++; }
  const hi = Math.floor(x), lo = Math.floor((x - hi) * 1e4 + 1e-6); return hi.toLocaleString('en-US') + u[i] + (lo ? lo + u[i - 1] : '');
}
// ---- 野原の魔物 ----
const FOE = [ // 季節（列）× 大きさ（行）
  ['はなぷに', 'しずくぷに', 'どんぐりぷに', 'こおりぷに'],
  ['はなびら蛾', 'ひとかげり', 'もみじかま', 'ゆきうさぎ'],
  ['さくら鹿', 'ひまわり亀', 'かぼちゃ男', 'つらら狼'],
  ['古桜の精', '入道雲', '千年狐', '氷の竜'],
];
const RING = [
  { lv: -2, hp: 0.9, atk: 6,  exp: 0.22, size: 0.8, spd: 1.3, see: 0 },
  { lv: 1,  hp: 1.8, atk: 9,  exp: 0.30, size: 1.1, spd: 2.5, see: 6 },
  { lv: 4,  hp: 3.2, atk: 13, exp: 0.42, size: 1.6, spd: 3.0, see: 8 },
  { lv: 9,  hp: 14,  atk: 20, exp: 2.2,  size: 2.8, spd: 2.2, see: 9 },
];
function foe(h, ring, season) {
  const R = RING[ring], lv = Math.max(1, h.lv + R.lv), g = grow(lv), hp = Math.ceil(11 * g * R.hp);
  return { ring, season, lv, hp, max: hp, atk: R.atk * g, exp: need(lv) * R.exp * (0.27 + 1.8 * Math.exp(-h.lv / 12)), name: FOE[ring][season] };
}
// 野原の被害は割り算の式。0 にはならないが、守りで小さくなる
const bite = (atk, def) => Math.max(1, Math.round(atk * atk / (atk + def)));
// 1レベルぶんずつ上げる。覚醒に届いたら知らせる
function gainExp(h, e) { const from = h.lv, up = gain(h, e); return { up, wake: MILE.filter(m => m > from && m <= h.lv).length }; }
function makeItem(h, kind, season, lv, q) {
  const it = { kind, season, lv, q: q[1], qname: q[0] };
  it.name = q[0] + (kind === 'weapon' ? ['花の剣', '日輪の剣', '紅葉の剣', '氷の剣'][SEASONS.indexOf(season)] : ARMOR[season].name);
  const old = kind === 'weapon' ? h.weapon : h.armors[season];
  it.better = !old || grow(lv) * it.q > grow(old.lv) * old.q;
  if (it.better) { if (kind === 'weapon') h.weapon = it; else { h.armors[season] = it; if (!h.wear) h.wear = season; } }
  return it;
}
// 魔王の技を、いまの自分が受けたらいくらか（野原の「物差し」）
const dressed = (h, wear) => wear === undefined || wear === h.wear ? h : Object.assign({}, h, { wear });
const ruler = (h, b, wear) => { const d = dressed(h, wear); return hit(BOSS[b].atk, stats(d).def, BOSS[b].type === 'all' ? 'curse' : BOSS[b].type, d.wear); };
// ---- 魔王戦。act() は起きたことの列を返す。画面はそれを順に見せるだけ ----
class Battle {
  constructor(h, r, seen) { this.h = h; this.r = r; this.bar = 0; this.bhp = BOSS[0].hp; this.hp = stats(h).hp; this.potions = 3; this.charge = false; this.n = 0; this.turn = 0; this.over = null; this.seen = seen || {}; this.best = 0; }
  next() { const B = BOSS[this.bar], type = B.type === 'all' ? CYCLE[this.n % 4] : B.type; return { type, atk: B.atk, move: B.move, bar: this.bar, known: !!this.seen[this.bar] }; }
  taking(wear) { const x = this.next(), d = dressed(this.h, wear); return hit(x.atk, stats(d).def, x.type, d.wear); }
  act(cmd) {
    if (this.over) return []; const ev = [], s = stats(this.h); let guard = false; this.turn++;
    if (cmd === 'run') { this.over = 'run'; return [{ t: 'run' }]; }
    if (cmd === 'potion') { if (this.potions < 1) { this.turn--; return [{ t: 'no' }]; } this.potions--; this.hp = s.hp; ev.push({ t: 'heal', hp: this.hp }); }
    else if (cmd === 'charge') { this.charge = true; ev.push({ t: 'charge' }); }
    else if (cmd === 'guard') { guard = true; ev.push({ t: 'guard' }); }
    else {
      const crit = this.r() < 0.1, k = (this.charge ? 3 : 1) * (crit ? 2 : 1) * (0.95 + this.r() * 0.1), charged = this.charge; this.charge = false;
      const dmg = Math.max(0, Math.floor(s.atk * 2 * k - BOSS[this.bar].def)); this.best = Math.max(this.best, dmg); this.bhp -= dmg;
      ev.push({ t: 'hit', dmg, crit, charged, left: Math.max(0, this.bhp) });
      if (this.bhp <= 0) {
        this.bar++; this.n = 0; ev.push({ t: 'break', bar: this.bar });
        if (this.bar >= BOSS.length) { this.over = 'win'; ev.push({ t: 'win' }); return ev; }
        this.bhp = BOSS[this.bar].hp;
      }
    }
    const x = this.next(), first = !this.seen[this.bar]; this.seen[this.bar] = 1; this.n++;
    const base = hit(x.atk * (guard ? 0.5 : 1), s.def, x.type, this.h.wear), A = this.h.wear && ARMOR[this.h.wear];
    this.hp -= base; ev.push({ t: 'strike', dmg: base, raw: x.atk, type: x.type, move: x.move, bar: this.bar, first, guard, fit: A ? (A.guard === x.type ? 1 : A.weak === x.type ? -1 : 0) : 0, hp: Math.max(0, this.hp) });
    if (this.hp <= 0) { this.over = 'lose'; ev.push({ t: 'lose', short: -this.hp + 1 }); }
    return ev;
  }
}
// 保存された勇者を確かめる。おかしければ null
function checkHero(h) {
  const ok = n => typeof n === 'number' && isFinite(n) && n >= 0, it = i => i && ok(i.lv) && ok(i.q) && i.q > 0;
  if (!h || !ok(h.lv) || h.lv < 1 || !ok(h.exp) || !it(h.weapon) || !h.armors || typeof h.armors !== 'object') return null;
  for (const s of Object.keys(h.armors)) if (!ARMOR[s] || !it(h.armors[s])) return null;
  if (h.wear && !h.armors[h.wear]) h.wear = null; h.seen = h.seen || {}; h.kills = h.kills || 0; h.deaths = h.deaths || 0; return h;
}
const api = { checkHero, RATE, MILE, SEASONS, ARMOR, QUALITY, BOSS, CYCLE, rng, grow, need, newHero, stats, hit, enemyLevel, gain, drop, kill, bossFight, fmt, FOE, RING, foe, bite, gainExp, makeItem, pickQ, ruler, Battle };
if (typeof module !== 'undefined') module.exports = api; root.CORE = api;
})(typeof window !== 'undefined' ? window : globalThis);
