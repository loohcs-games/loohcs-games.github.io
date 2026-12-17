// 自己テスト。index.html?test、または node test.js
(function (root) {
'use strict';
const node = typeof module !== 'undefined', C = node ? require('./core.js') : root.CORE, F = node ? require('./field.js') : root.FIELD, A = node ? require('./auto.js') : root.AUTO; const L = [], T = (n, f) => { let ok = false, e = ''; try { ok = !!f(); } catch (x) { e = x.message; } L.push([n, ok, e]); };
const hero = (lv, q = 1.6, only) => { const h = C.newHero(); h.lv = lv; h.seen = {}; const Q = ['', q]; C.makeItem(h, 'weapon', 'haru', lv, Q); for (const s of only || C.SEASONS) C.makeItem(h, 'armor', s, lv, Q); return h; };
const fight = (h, seed, f = A.fight) => { const b = new C.Battle(h, C.rng(seed), {}); while (!b.over && b.turn < 300) b.act(f(b)); return b; };
function run() {
  T('はじめは HP 30', () => C.stats(C.newHero()).hp === 30);
  T('はじめの魔王の一撃は 24万近く、即死', () => { const h = C.newHero(), b = new C.Battle(h, C.rng(1), {}), e = b.act('attack').find(x => x.t === 'strike'); return e.dmg > 239000 && e.dmg <= 240000 && b.over === 'lose'; });
  T('守りが24万をこえると ふつうの攻撃は 0', () => { const h = hero(95); h.wear = 'haru'; return C.stats(h).def >= 2.4e5 && C.ruler(h, 0) === 0; });
  T('そのとき 120万の劫火は まだ致命傷', () => { for (let l = 60; l < 130; l++) { const h = hero(l); h.wear = 'haru'; if (C.ruler(h, 0) === 0) return C.ruler(h, 1) > C.stats(h).hp; } });
  T('得意な型は 1/4、苦手な型は 2倍', () => C.hit(1000, 0, 'fire', 'natsu') === 250 && C.hit(1000, 0, 'ice', 'natsu') === 2000 && C.hit(1000, 0, 'curse', 'natsu') === 1000);
  T('四つの型に 強い防具が 1着ずつ', () => new Set(Object.values(C.ARMOR).map(a => a.guard)).size === 4);
  T('最後の帯は 4つの型を順に撃つ', () => { const b = new C.Battle(hero(250, 12), C.rng(1), {}); b.bar = 3; b.bhp = C.BOSS[3].hp; const s = []; for (let i = 0; i < 4; i++) { s.push(b.next().type); b.n++; } return new Set(s).size === 4; });
  T('レベル196で四着そろえば 着がえて勝てる', () => [1, 2, 3, 4, 5].every(s => fight(hero(196), s).over === 'win'));
  T('同じ強さでも 着がえなければ負ける', () => C.SEASONS.every(w => { const h = hero(196); h.wear = w; return fight(h, 3, b => b.taking() >= b.hp && b.potions && C.stats(h).hp > b.taking() ? 'potion' : 'attack').over !== 'win'; }));
  T('ためると 3倍になる', () => { const h = hero(150), a = new C.Battle(h, () => .5, {}), b = new C.Battle(h, () => .5, {}); const x = a.act('attack')[0].dmg; b.act('charge'); return b.act('attack')[0].dmg > x * 2.9; });
  T('まもると 威力が半分になる', () => { const h = hero(60); const a = new C.Battle(h, C.rng(1), {}).act('guard').find(e => e.t === 'strike'); return a.dmg < C.ruler(h, 0) * .51 + 1; });
  T('くすりは 3つまで', () => { const b = new C.Battle(hero(120), C.rng(1), {}); let n = 0; for (let i = 0; i < 5; i++) if (b.act('potion')[0].t === 'heal') n++; return n === 3 && b.potions === 0; });
  T('節目で 全能力が2倍', () => C.grow(10) / C.grow(9) > 2.1 && C.grow(11) / C.grow(10) < 1.2);
  T('桁の読み', () => C.fmt(240000) === '24万' && C.fmt(120000000) === '1億2,000万'.replace(',', '') && C.fmt(0) === '0');
  T('魔物は レベルに合わせて強くなる', () => C.foe(hero(50), 1, 0).hp > C.foe(hero(10), 1, 0).hp * 20);
  T('外側の魔物ほど 経験値が多い', () => { const h = hero(40), e = [0, 1, 2, 3].map(r => C.foe(h, r, 0).exp); return e[0] < e[1] && e[1] < e[2] && e[2] < e[3]; });
  T('四季の場所と 落ちる防具が合う', () => { const f = new F.Field(hero(5), 3); return f.foes.every(e => F.seasonAt(e.x, e.z) === e.season || Math.min(Math.abs(e.x), Math.abs(e.z)) < 4); });
  T('置きものに 歩いて届く', () => { const f = new F.Field(C.newHero(), 1); return F.SPOTS.every(s => { for (let a = 0; a < 6.28; a += .2) for (let r = .2; r < s.r; r += .2) if (!f.blocked(s.x + Math.cos(a) * r, s.z + Math.sin(a) * r, .32)) return true; return false; }); });
  T('出発点から 四方へ歩いて行ける', () => { const f = new F.Field(C.newHero(), 1), seen = new Set(['0,11']), q = [[0, 11]]; while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + a) + ',' + (j + b); if (!seen.has(k) && !f.blocked((i + a) / 2, (j + b) / 2, .32)) { seen.add(k); q.push([i + a, j + b]); } } } return [[-40, -34], [36, -40], [40, 36], [-38, 38]].every(p => { for (let a = -3; a < 4; a++) for (let b = -3; b < 4; b++) if (seen.has((p[0] + a) + ',' + (p[1] + b))) return true; }); });
  T('やられても 何も失わず 台座の前にもどる', () => { const h = hero(20), f = new F.Field(h, 1), lv = h.lv; f.x = 15; f.hurt(1e30, f.foes[0]); return f.x === 0 && h.lv === lv && f.hp === C.stats(h).hp; });
  T('鍵にふれると たずねられる', () => { const f = new F.Field(C.newHero(), 1); f.z = 2; const n = f.near(), r = n && f.touch(n); if (!n || n.id !== 'gate') return false; r.yes(); return f.ev.some(e => e.t === 'boss'); });
  T('商人は レベルをとって 伝説の剣をわたす', () => { const h = hero(60), f = new F.Field(h, 1); const o = { id: 'peddler', x: 0, z: 9, season: 0 }; f.touch(o).yes(); return h.lv === 56 && h.weapon.q === 5; });
  T('迷子のぷには 家につくと 経験値をくれる', () => { const h = hero(30), f = new F.Field(h, 1), o = { id: 'lost', x: -13, z: -13, age: 0, life: 99, home: 0, follow: true }; f.things.push(o); f.x = -13; f.z = -12; const l = h.lv; f.step(.016, {}); return o.gone && h.lv > l; });
  T('着がえの予測と 実際の被害が合う', () => { const h = hero(90); C.SEASONS.forEach((s, i) => { h.armors[s].lv = 90 - i * 25; }); const b = new C.Battle(h, C.rng(1), {}); b.bar = 1; return C.SEASONS.every(s => { const p = b.taking(s), w = h.wear; h.wear = s; const q = b.taking(); h.wear = w; return p === q; }); });
  T('宝箱は 1回しか開かない', () => { const f = new F.Field(C.newHero(), 1); f.foes = []; f.things = [{ id: 'chest', x: 1.5, z: 5.4, r: 1.7, season: 0, age: 0, life: 60 }]; f.touch(f.near()); f.step(.05, { x: 1 }); return f.ev.filter(e => e.t === 'open').length === 1; });
  T('いまの剣より弱いなら 商人は売らない', () => { const h = hero(60, 12), f = new F.Field(h, 1), r = f.touch({ id: 'peddler', x: 0, z: 9, season: 0 }); return !r.yes && h.lv === 60; });
  T('0の知らせは いまの防具で 本当に0のとき', () => { const h = hero(80); h.wear = 'fuyu'; const f = new F.Field(h, 1); f.check(); const a = f.zero; h.wear = 'aki'; f.check(); return !a && f.zero; });
  T('こわれた記録は 受けとらない', () => !C.checkHero({}) && !C.checkHero(null) && !C.checkHero({ lv: NaN }) && !!C.checkHero(JSON.parse(JSON.stringify(hero(9)))));
  T('記録は 文字にして もどせる', () => { const h = hero(77), k = JSON.parse(JSON.stringify(h)); return JSON.stringify(C.stats(k)) === JSON.stringify(C.stats(h)); });
  for (const s of [1, 2]) T('自動操作で 最後まで勝てる（種 ' + s + '）', () => { const h = C.newHero(); h.seen = {}; const f = new F.Field(h, s), st = {}; for (let i = 0; i < 60 * 60 * 45; i++) { f.step(1 / 60, A.walk(f, st)); f.ev.length = 0; if (i % 1800 === 1799) { const w = h.wear, b = fight(h, i); h.wear = w; if (b.over === 'win') return f.t > 480; } } return false; });
  return L;
}
if (node) { run(); for (const l of L) console.log(l[1] ? 'ok ' : 'NG ', l[0], l[2]); console.log(L.filter(l => l[1]).length + '/' + L.length); process.exitCode = L.every(l => l[1]) ? 0 : 1; }
else if (new URLSearchParams(location.search).has('test')) { root.TESTING = true; addEventListener('DOMContentLoaded', () => setTimeout(() => { run(); root.TEST = L; const n = L.filter(l => l[1]).length; document.body.innerHTML = `<div style="padding:24px;height:100vh;overflow:auto"><h1>${n}/${L.length}</h1>${L.map(l => `<div style="color:${l[1] ? '#9fe09f' : '#ff7a7a'}">${l[1] ? '○' : '×'} ${l[0]} ${l[2]}</div>`).join('')}</div>`; }, 50)); }
})(typeof window !== 'undefined' ? window : globalThis);
