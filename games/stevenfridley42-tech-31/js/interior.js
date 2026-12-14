// ===== 建物の中（歩いて物や人に近づき、Eで使う） =====
const WH = 66; // 奥の壁の高さ（画素）

// ---------- 家具の絵 ----------
function isoBox(b, P, x, y, z, w, d, h, top, l, r) {
  if (top) b.poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], top);
  if (l) b.poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], l);
  if (r) b.poly([P(x + w, y + d, z), P(x + w, y, z), P(x + w, y, z + h), P(x + w, y + d, z + h)], r);
}
const WB = (c, k = 1) => [mul(c, 1.12 * k), mul(c, k), mul(c, .78 * k)];
const BOOKC = ['#8a2a2a', '#2a4a8a', '#3a6a3a', '#a8782a', '#5a2a6a', '#6a4a2a', '#2a5a5a', '#c8b07a'].map(C);
const FURN = {
  desk: { sz: [2, 1, 34], draw(b, P) { const [t, l, r] = WB(WOOD); isoBox(b, P, .1, .15, 0, 1.8, .7, 13, WOODL, l, r); isoBox(b, P, .5, .3, 13, .7, .4, 1, C('#f4ecd4')); isoBox(b, P, 1.35, .35, 13, .2, .2, 4, C('#2a2a3a'), C('#1a1a26'), C('#14141e')); const q = P(1.45, .45, 17); b.line(q[0], q[1], q[0] + 4, q[1] - 8, C('#f4f4f0')); } },
  table: { sz: [2, 2, 26], draw(b, P, v) { const cl = [WOODL, C('#a83a3a'), C('#3a5a8a')][v % 3]; isoBox(b, P, .15, .15, 0, 1.7, 1.7, 12, cl, mul(cl, .8), mul(cl, .66)); [[.5, .5], [1.2, .7], [.8, 1.3], [1.4, 1.3]].forEach(([x, y], i) => { const q = P(x, y, 12); if (i % 2) { b.rect(q[0] - 1, q[1] - 4, 3, 4, C('#8a6a4a')); b.px(q[0], q[1] - 4, C('#f4ecd4')); } else b.disc(q[0], q[1] - 1, 2.5, C('#d8c8a8'), 1.4); }); } },
  counter: { sz: [3, 1, 34], draw(b, P, v) { isoBox(b, P, 0, .2, 0, 3, .7, 14, WOODL, (x, y) => (Math.floor(x / 4) % 2 ? WOOD : mul(WOOD, .9)), WOODD); const goods = [['#b8782a', '#d8a04a', '#8a5a2a'], ['#5a7a3a', '#8a3a2a', '#3a5a2a'], ['#d8d0b0', '#8ab08a', '#c87a5a']][v % 3].map(C); for (let i = 0; i < 6; i++) { const q = P(.3 + i * .45, .5, 14); if (v % 3 === 1) { b.rect(q[0] - 1, q[1] - 6, 2, 6, goods[i % 3]); b.px(q[0], q[1] - 7, C('#4a3a2a')); } else b.disc(q[0], q[1] - 2, 2.5, goods[i % 3], 1.8); } } },
  shelf: { sz: [2, 1, 52], draw(b, P, v) { isoBox(b, P, 0, 0, 0, 2, .5, 44, WOODD, (x, y) => { const k = (y - x * .5 + 400) % 11; if (k < 1.2) return WOODD; const col = v === 1 ? (Math.floor(x / 3) % 3 === 0 ? null : [C('#6a8a5a'), C('#c8b07a'), C('#8a5a3a'), C('#5a7a9a')][Math.floor(x / 3 + y / 11) % 4]) : BOOKC[Math.floor(hsh(Math.floor(x / 2), Math.floor((y - x * .5 + 400) / 11), 3) * 8)]; return col ? (k < 2.5 ? mul(col, .7) : col) : C('#3a2414'); }, (x, y) => ((y - x * .5) % 11 < 1.2 ? WOODD : mul(WOOD, .8))); } },
  lectern: { sz: [1, 1, 30], draw(b, P) { isoBox(b, P, .35, .35, 0, .3, .3, 16, WOOD, WOOD, WOODD); isoBox(b, P, .2, .2, 0, .6, .6, 2, WOODD, WOODD, WOODD); b.poly([P(.1, .2, 16), P(.9, .2, 20), P(.9, .8, 20), P(.1, .8, 16)], WOODL); b.poly([P(.25, .3, 17), P(.75, .3, 19.5), P(.75, .7, 19.5), P(.25, .7, 17)], C('#f8f0dc')); const q = P(.5, .5, 19); b.line(q[0], q[1] - 3, q[0], q[1] + 3, C('#a89a7a')); } },
  board: { sz: [1, 1, 44], draw(b, P) { isoBox(b, P, .1, .5, 0, .12, .12, 34, WOODD, WOODD, WOODD); isoBox(b, P, .8, .5, 0, .12, .12, 34, WOODD, WOODD, WOODD); isoBox(b, P, 0, .45, 14, 1, .1, 22, WOOD, (x, y) => { const k = hsh(Math.floor(x / 4), Math.floor((y - x * .5 + 300) / 6), 2); return k < .55 ? C(k < .2 ? '#f4ecd4' : k < .4 ? '#e8dcc0' : '#f8f4e8') : C('#9a6a3e'); }, WOODD); } },
  altar: { sz: [2, 1, 48], draw(b, P) { isoBox(b, P, .1, .2, 0, 1.8, .6, 15, C('#f4f0e4'), (x, y) => ((y - x * .5 + 400) % 15 < 4 ? C('#b8282a') : C('#ece6d6')), C('#d0cab8')); const q = P(1, .4, 15); b.rect(q[0] - 1, q[1] - 16, 3, 16, C('#e0b84a')); b.rect(q[0] - 5, q[1] - 12, 11, 3, C('#e0b84a')); [[.4, .4], [1.6, .4]].forEach(([x, y]) => { const c = P(x, y, 15); b.rect(c[0], c[1] - 8, 2, 8, C('#f4f0e0')); b.px(c[0], c[1] - 10, C('#ffd870')); b.px(c[0] + 1, c[1] - 9, C('#ffb040')); }); } },
  pew: { sz: [2, 1, 22], draw(b, P) { isoBox(b, P, 0, .25, 0, 2, .45, 7, WOODL, WOOD, WOODD); isoBox(b, P, 0, .7, 0, 2, .12, 15, WOOD, WOOD, WOODD); } },
  throne: { sz: [2, 2, 56], draw(b, P, v) { const red = v ? C('#e8e0c8') : C('#a8282a'); isoBox(b, P, 0, 0, 0, 2, 2, 5, red, mul(red, .75), mul(red, .6)); isoBox(b, P, .55, .6, 5, .9, .8, 10, C('#e0b84a'), C('#c8982a'), C('#a8781a')); isoBox(b, P, .55, .45, 5, .9, .2, 38, C('#e0b84a'), (x, y) => ((x + y) % 5 === 0 ? C('#e0b84a') : red), C('#a8781a')); const q = P(1, .5, 46); b.disc(q[0], q[1], 4, C('#e8c050')); } },
  chest: { sz: [1, 1, 20], draw(b, P) { isoBox(b, P, .15, .2, 0, .7, .55, 10, mul(WOOD, .9), (x) => (x % 6 === 0 ? C('#5a5a62') : WOOD), WOODD); const q = P(.5, .5, 10); b.disc(q[0], q[1] - 1, 2.5, C('#f0c850'), 1.5); b.px(q[0] + 2, q[1] - 2, C('#fff0a0')); } },
  bed: { sz: [1, 2, 22], draw(b, P) { isoBox(b, P, 0, 0, 0, 1, 2, 7, WOODL, WOOD, WOODD); isoBox(b, P, .05, .55, 7, .9, 1.4, 3, C('#a8384a'), C('#8a2a3a'), C('#7a2232')); isoBox(b, P, .15, .1, 7, .7, .4, 4, C('#f4f0e4'), C('#e0dace'), C('#d0cab8')); isoBox(b, P, 0, 0, 0, 1, .1, 18, WOOD, WOOD, WOODD); } },
  oven: { sz: [2, 2, 44], draw(b, P) { const br = C('#a8583a'); isoBox(b, P, 0, 0, 0, 2, 1.8, 18, mul(br, 1.1), (x, y) => ((y - x * .5 + 400) % 4 < 1 || x % 6 === 0 ? mul(br, .8) : br), mul(br, .75)); const c = P(1, .9, 18); b.disc(c[0], c[1] - 4, 15, (x, y, dx, dy) => (dy > .2 ? null : dx < -.2 ? mul(br, 1.12) : br), 12); const m = P(1, 1.8, 0); b.disc(m[0], m[1] - 7, 6, (x, y, dx, dy) => (dy > .6 ? null : dy > .1 ? C('#ffb040') : C('#e85a20')), 7); b.rect(m[0] - 4, m[1] - 3, 9, 2, C('#ffd060')); } },
  anvil: { sz: [1, 1, 26], draw(b, P) { isoBox(b, P, .25, .25, 0, .5, .5, 9, C('#8a6a4a'), C('#6a4a2a'), C('#5a3a1e')); isoBox(b, P, .2, .35, 9, .6, .3, 4, C('#6a6e76'), C('#4a4e56'), C('#3a3e46')); const q = P(.2, .5, 13); b.poly([[q[0] - 5, q[1] - 2], [q[0] + 1, q[1] - 3], [q[0] + 1, q[1]]], C('#4a4e56')); } },
  forge: { sz: [2, 1, 40], draw(b, P) { const s = C('#7a746a'); isoBox(b, P, 0, 0, 0, 2, .9, 14, C('#3a2a22'), (x, y) => ((y - x * .5 + 400) % 5 < 1 ? mul(s, .8) : s), mul(s, .75)); for (let i = 0; i < 10; i++) { const q = P(.3 + hsh(i, 1) * 1.4, .2 + hsh(i, 2) * .5, 14); b.px(q[0], q[1], C(i % 3 ? '#ff8a20' : '#ffd060')); b.px(q[0], q[1] - 1, C('#e84a10')); } isoBox(b, P, .8, .1, 14, .4, .4, 20, C('#5a544a'), C('#5a544a'), C('#4a443a')); } },
  press: { sz: [2, 1, 50], draw(b, P) { [[.1, .2], [1.7, .2]].forEach(([x, y]) => isoBox(b, P, x, y, 0, .2, .6, 40, WOOD, WOOD, WOODD)); isoBox(b, P, 0, .15, 34, 2, .7, 6, WOODL, WOOD, WOODD); isoBox(b, P, .4, .2, 12, 1.2, .6, 4, WOODL, WOOD, WOODD); isoBox(b, P, .5, .3, 16, 1, .4, 1, C('#f4ecd4')); const q = P(1, .5, 22); b.rect(q[0] - 1, q[1] - 12, 2, 12, C('#5a5a62')); b.rect(q[0] - 7, q[1] - 8, 14, 2, WOODD); } },
  tub: { sz: [2, 2, 26], draw(b, P) { const c = P(1, 1, 0); b.disc(c[0], c[1] - 6, 22, (x, y, dx, dy) => (dy > 0 ? WOODD : WOOD), 11); b.rect(c[0] - 22, c[1] - 12, 44, 7, (x) => (Math.floor(x / 4) % 2 ? WOOD : mul(WOOD, .88))); b.disc(c[0], c[1] - 12, 22, (x, y, dx, dy) => (dx * dx + dy * dy > .72 ? WOODL : (hsh(x, y, 4) < .1 ? C('#cfe8f2') : C('#6aaecc'))), 11); } },
  rack: { sz: [2, 1, 46], draw(b, P) { isoBox(b, P, 0, .4, 0, 2, .2, 30, WOOD, WOOD, WOODD); for (let i = 0; i < 5; i++) { const q = P(.2 + i * .38, .6, 4); b.line(q[0], q[1], q[0], q[1] - 34, C('#7a6a5a')); b.px(q[0], q[1] - 35, C('#d8dce0')); b.px(q[0], q[1] - 36, C('#d8dce0')); } const s = P(1, .62, 16); b.disc(s[0], s[1], 6, (x, y, dx) => (Math.abs(dx) < .2 ? C('#e8e0d0') : C('#c4262a')), 7); } },
  pulpit: { sz: [1, 1, 50], draw(b, P) { isoBox(b, P, .2, .2, 0, .6, .6, 24, WOODL, (x) => (x % 5 === 0 ? WOODD : WOOD), WOODD); isoBox(b, P, .1, .1, 38, .8, .8, 4, WOODL, WOOD, WOODD); isoBox(b, P, .45, .1, 24, .1, .1, 14, WOODD, WOODD, WOODD); } },
  booth: { sz: [1, 1, 46], draw(b, P) { isoBox(b, P, 0, 0, 0, 1, .9, 36, C('#4a2a1a'), (x, y) => { const k = (y - x * .5 + 400) % 36; return x % 16 > 3 && x % 16 < 12 && k > 4 ? C('#8a2030') : C('#5a3420'); }, C('#3a2010')); b.poly([P(-.05, -.05, 36), P(1.05, -.05, 36), P(.5, .45, 44)], C('#3a2010')); } },
  astro: { sz: [1, 1, 40], draw(b, P) { isoBox(b, P, .1, .1, 0, .8, .8, 12, WOODL, WOOD, WOODD); const q = P(.5, .5, 12); b.rect(q[0], q[1] - 8, 1, 8, C('#a8782a')); b.disc(q[0], q[1] - 16, 8, (x, y, dx, dy) => { const r = dx * dx + dy * dy; return r > .7 || Math.abs(dy) < .12 || Math.abs(dx) < .12 ? C('#e0b84a') : null; }); b.disc(q[0], q[1] - 16, 2, C('#3a6ab0')); } },
  horse: { sz: [2, 1, 40], draw(b, P, v) { const col = [C('#8a5a32'), C('#5a4032'), C('#d8d0c0')][v % 3], cd = mul(col, .75), m = C('#2a1e18'); const q = P(1, .5, 0); const x = q[0], y = q[1]; [-9, -5, 6, 10].forEach((dx, i) => b.rect(x + dx, y - 12, 2, 12, i % 2 ? cd : col)); b.disc(x, y - 17, 13, (X, Y, dx, dy) => (dy > .4 ? cd : col), 6); b.poly([[x + 9, y - 20], [x + 15, y - 30], [x + 19, y - 30], [x + 15, y - 18]], col); b.disc(x + 18, y - 30, 4, col, 2.5); b.px(x + 19, y - 31, m); b.line(x + 10, y - 22, x + 15, y - 31, m); b.line(x + 11, y - 22, x + 16, y - 31, m); b.line(x - 13, y - 19, x - 16, y - 9, m); b.line(x - 12, y - 19, x - 15, y - 9, m); b.rect(x - 4, y - 24, 8, 3, C('#7a2a2a')); } },
  hearth: { sz: [2, 1, 56], draw(b, P) { const s = C('#9a948a'); isoBox(b, P, 0, 0, 0, 2, .7, 30, mul(s, 1.1), (x, y) => { const k = (y - x * .5 + 400); return k % 5 < 1 || (x + Math.floor(k / 5) * 3) % 8 === 0 ? mul(s, .8) : s; }, mul(s, .75)); const m = P(1, .7, 0); b.rect(m[0] - 8, m[1] - 16, 16, 15, C('#2a1a14')); for (let i = 0; i < 12; i++) b.px(m[0] - 6 + hsh(i, 3) * 12, m[1] - 3 - hsh(i, 4) * 9, C(i % 3 ? '#ff8a20' : '#ffd060')); b.rect(m[0] - 6, m[1] - 2, 12, 2, C('#5a3a22')); isoBox(b, P, .6, .1, 30, .8, .5, 22, s, s, mul(s, .75)); } },
  candle: { sz: [1, 1, 30], block: false, draw(b, P) { const q = P(.5, .5, 0); b.rect(q[0], q[1] - 18, 1, 18, C('#a8782a')); b.rect(q[0] - 2, q[1] - 1, 5, 1, C('#a8782a')); b.rect(q[0] - 1, q[1] - 22, 3, 4, C('#f4f0e0')); b.px(q[0], q[1] - 24, C('#ffd870')); b.px(q[0], q[1] - 25, C('#fff0b0')); } },
  font: { sz: [1, 1, 24], draw(b, P) { isoBox(b, P, .35, .35, 0, .3, .3, 10, C('#c8c0b0'), C('#b0a898'), C('#989080')); const q = P(.5, .5, 10); b.disc(q[0], q[1] - 3, 10, (x, y, dx, dy) => (dx * dx + dy * dy > .6 ? C('#d8d0c0') : C('#6aaecc')), 5); } },
  plant: { sz: [1, 1, 26], draw(b, P) { const q = P(.5, .5, 0); b.rect(q[0] - 4, q[1] - 8, 9, 8, C('#b8603a')); b.rect(q[0] - 5, q[1] - 9, 11, 2, C('#c8704a')); for (let i = 0; i < 14; i++) b.disc(q[0] - 6 + hsh(i, 7) * 12, q[1] - 12 - hsh(i, 8) * 10, 2.5, C(i % 3 ? '#4a8a3a' : '#6aaa4a')); } },
  sacks: { sz: [1, 1, 20], draw(b, P) { [[.3, .4], [.7, .5], [.5, .3]].forEach(([x, y], i) => { const q = P(x, y, i === 2 ? 7 : 0); b.disc(q[0], q[1] - 6, 6, (X, Y, dx, dy) => (dy > .3 ? C('#b8a070') : C('#d8c08a')), 7); b.rect(q[0] - 1, q[1] - 13, 3, 2, C('#8a6a3a')); }); } },
  globe: { sz: [1, 1, 34], draw(b, P) { FURN.astro.draw(b, P); } },
  barrel: { prop: 'barrel' }, crate: { prop: 'crate' }, hay: { prop: 'hay' }, bench: { prop: 'bench' },
};
function furnSprite(type, v = 0) {
  return cached('furn|' + type + '|' + v, () => {
    const F = FURN[type];
    if (F.prop) { const s = propSprite(F.prop, v); return { c: s, ax: s.width / 2, ay: F.prop === 'bench' ? s.height * .6 : s.height - 4 }; }
    const [w, d, H] = F.sz, b = new PB((w + d) * 16 + 10, (w + d) * 8 + H + 10), ox = d * 16 + 5, oy = H + 5;
    const P = (x, y, z = 0) => [Math.round(ox + (x - y) * 16), Math.round(oy + (x + y) * 8 - z)];
    F.draw(b, P, v); b.outline(C('#2a1a10'));
    const c = P(w / 2, d / 2, 0); return { c: b.canvas(), ax: c[0], ay: c[1] };
  });
}

// ---------- 何をどこに置くか ----------
// 命令ごとの家具と、そばに立つ係の人
const CMD_OBJ = {
  submit: ['desk', 'dominican', '学会の書記'], teach: ['lectern', null], quodlibet: ['board', null], shop: ['shelf', 'merchant', '書籍商'], observe: ['astro', 'secular', '観測係'],
  archive: ['shelf', 'dominican', '司書'], translate: ['desk', 'greek', '翻訳者'], print: ['press', 'folkM', '印刷工'], greek: ['lectern', 'greek', 'ギリシア人学者'],
  hire_merc: ['rack', 'knight', '傭兵隊長'], hire_templar: ['rack', 'knight', 'テンプル騎士'], hire_teutonic: ['rack', 'knight', 'ドイツ騎士'], hire_lawyer: ['desk', 'secular', '弁護士'],
  heal: ['bed', 'secular', '医師'], pilgrim: ['altar', null], council: ['table', 'cardinal', '枢機卿'], summa: ['altar', null], papal_audience: ['throne', 'pope', '教皇'],
  donate: ['chest', 'dominican', '会計係の修道士'], promote: ['desk', 'cardinal', '枢機卿'], simony: ['chest', 'bishop', '司教'], ban_field: ['desk', 'inquisitor', '検閲官'],
  confess: ['booth', 'dominican', '聴罪司祭'], accuse: ['desk', 'inquisitor', '異端審問官'], indulgence: ['counter', 'dominican', '贖宥状売り'], preach_people: ['pulpit', null], reform: ['board', null],
  audience_france: ['throne', 'noble', 'フランス王'], audience_empire: ['throne', 'noble', '皇帝'], audience_bohemia: ['throne', 'noble', 'ボヘミア王'], audience_saxony: ['throne', 'noble', 'ザクセン選帝侯'],
  audience_england: ['throne', 'noble', 'ランカスター公'], audience_florence: ['throne', 'merchant', 'メディチ家の当主'], dedicate: ['desk', 'secular', '皇帝の書記官'],
  buy_bread: ['counter', 'folkW', 'パン屋のおかみ'], arms: ['anvil', 'folkM', '鍛冶の親方'], rumor: ['counter', 'folkM', '酒場の主人'], drink: ['table', null], medicine: ['counter', 'secular', '薬師'],
  oldbook: ['shelf', 'folkM', '製本屋の主人'], bindwork: ['desk', null], horse: ['horse', 'folkM', '馬丁'], bath: ['tub', 'folkW', '湯女'], pray: ['altar', null],
  study: ['desk', null], rest: ['bed', 'folkW', '宿のおかみ'],
};
const ROOM_DEF = {
  univ: { w: 12, d: 9, floor: 'stone', wall: 'stone', win: 'arch', spots: [[2, 1], [6, 2], [9, 1], [1, 5], [10, 5]], decor: [['pew', 4, 4], ['pew', 7, 4], ['pew', 4, 6], ['pew', 7, 6], ['shelf', 0, 2, 0], ['candle', 5, 1], ['candle', 8, 1]], extras: ['franciscan', 'secular', 'dominican', 'secular'], banner: '#2a4a8a' },
  church: { w: 14, d: 8, floor: 'checker', wall: 'stone', win: 'stained', spots: [[6, 1], [2, 1], [11, 1], [1, 5], [12, 5]], decor: [['pew', 3, 3], ['pew', 6, 3], ['pew', 9, 3], ['pew', 3, 5], ['pew', 9, 5], ['candle', 5, 1], ['candle', 8, 1], ['font', 12, 3]], rug: [6, 2, 2, 6, '#8a2030'], extras: ['folkW', 'folkM', 'dominican'] },
  palace: { w: 12, d: 9, floor: 'checker', wall: 'rich', win: 'arch', spots: [[5, 1], [1, 1], [9, 1], [1, 5], [10, 5]], decor: [['candle', 4, 1], ['candle', 8, 1], ['plant', 0, 8], ['chest', 11, 3]], rug: [5, 3, 2, 6, '#a8282a'], extras: ['knight', 'knight', 'noble'], banner: '#a8282a' },
  court: { w: 11, d: 8, floor: 'checker', wall: 'wood', win: 'arch', spots: [[4, 1], [1, 1], [8, 1], [1, 5], [9, 5]], decor: [['pew', 3, 4], ['pew', 6, 4], ['pew', 3, 6], ['pew', 6, 6], ['candle', 7, 1]], extras: ['secular', 'secular', 'inquisitor'], banner: '#3a3a4a' },
  castle: { w: 10, d: 9, floor: 'stone', wall: 'stone', win: 'small', spots: [[4, 1], [1, 1], [7, 1], [1, 5], [8, 5]], decor: [['hearth', 4, 0], ['barrel', 0, 8], ['barrel', 1, 8], ['table', 5, 5, 0], ['rack', 7, 7]], extras: ['knight', 'knight', 'knight'], banner: '#c4262a' },
  order: { w: 11, d: 8, floor: 'stone', wall: 'stone', win: 'small', spots: [[4, 1], [1, 1], [8, 1], [1, 5], [9, 5]], decor: [['table', 4, 4, 0], ['candle', 3, 1], ['rack', 7, 6]], extras: ['knight', 'dominican', 'knight'], banner: '#ecebe6' },
  library: { w: 11, d: 8, floor: 'wood', wall: 'plaster', win: 'arch', spots: [[5, 2], [1, 4], [8, 4], [4, 6]], decor: [['shelf', 1, 0], ['shelf', 3, 0], ['shelf', 7, 0], ['shelf', 9, 0], ['desk', 2, 6], ['desk', 7, 6], ['candle', 5, 5]], extras: ['dominican', 'franciscan', 'secular'] },
  shop: { w: 9, d: 7, floor: 'wood', wall: 'plaster', win: 'small', spots: [[3, 1], [6, 1], [1, 4], [7, 4]], decor: [['shelf', 0, 0], ['crate', 8, 6], ['barrel', 0, 6], ['press', 4, 4]], extras: ['folkM', 'secular'] },
  inn: { w: 10, d: 8, floor: 'wood', wall: 'plaster', win: 'small', spots: [[2, 1], [7, 1]], decor: [['hearth', 4, 0], ['table', 3, 4, 0], ['table', 6, 5, 1], ['bench', 2, 6], ['barrel', 9, 3], ['barrel', 9, 4], ['plant', 0, 7]], extras: ['folkM', 'merchant', 'folkW'] },
  bakery: { w: 8, d: 6, floor: 'tile', wall: 'plaster', win: 'small', spots: [[2, 1]], decor: [['oven', 6, 0], ['sacks', 0, 4], ['sacks', 1, 5], ['crate', 7, 5], ['table', 4, 3, 0]], extras: ['folkW', 'child'], cv: 0 },
  smith: { w: 8, d: 6, floor: 'dirt', wall: 'stone', win: 'small', spots: [[3, 2]], decor: [['forge', 5, 0], ['rack', 0, 1], ['barrel', 7, 4], ['crate', 6, 5]], extras: ['folkM'] },
  tavern: { w: 11, d: 8, floor: 'wood', wall: 'wood', win: 'small', spots: [[2, 1], [6, 4]], decor: [['hearth', 8, 0], ['table', 2, 5, 1], ['table', 8, 4, 0], ['barrel', 0, 1], ['barrel', 0, 2], ['bench', 5, 7], ['candle', 5, 1]], extras: ['folkM', 'folkM', 'merchant', 'folkW', 'knight', 'secular'], cv: 1 },
  apothecary: { w: 8, d: 6, floor: 'tile', wall: 'plaster', win: 'small', spots: [[2, 1]], decor: [['shelf', 1, 0, 1], ['shelf', 5, 0, 1], ['plant', 7, 2], ['plant', 0, 5], ['table', 5, 3, 2]], extras: ['folkW'], cv: 2 },
  bookbinder: { w: 8, d: 6, floor: 'wood', wall: 'plaster', win: 'small', spots: [[1, 0], [4, 2]], decor: [['shelf', 5, 0], ['press', 6, 3], ['crate', 0, 5], ['candle', 3, 1]], extras: ['secular'] },
  stable: { w: 10, d: 6, floor: 'straw', wall: 'wood', win: 'small', spots: [[3, 2]], decor: [['horse', 6, 2, 1], ['horse', 6, 4, 2], ['hay', 0, 0], ['hay', 1, 0], ['hay', 9, 0], ['barrel', 9, 5]], extras: ['folkM'] },
  bath: { w: 8, d: 7, floor: 'tile', wall: 'byz', win: 'arch', spots: [[3, 2]], decor: [['tub', 5, 4], ['bench', 0, 3], ['bench', 0, 5], ['plant', 7, 0]], extras: ['folkM', 'folkW'] },
  chapel: { w: 8, d: 7, floor: 'stone', wall: 'stone', win: 'stained', spots: [[3, 1]], decor: [['pew', 2, 3], ['pew', 5, 3], ['pew', 2, 5], ['pew', 5, 5], ['candle', 2, 1], ['candle', 6, 1]], extras: ['folkW', 'folkM'] },
};
const STAFF_TALK = {
  univ: ['論文は審査に回るよ。出来のいいものなら名声が上がる。', '講義はいつでも歓迎だ。学生は多いからね。', '学寮の食事はひどいもんだよ。'],
  church: ['静かに。ここは祈りの場です。', '巡礼の方は祭壇へどうぞ。', '神のご加護がありますように。'],
  palace: ['陛下はお忙しい。用件は手短に。', '庇護を求める学者は多いのだ。', 'この宮廷では、学者も政治の駒だよ。'],
  court: ['法廷では言葉ひとつで首が飛ぶ。', '弁護人を雇っておくと安心だよ。'],
  castle: ['腕の立つ傭兵ならここで雇える。', '街道には盗賊が多い。護衛は大事だぞ。'],
  order: ['騎士団の誓いは重い。', '我らの剣は信仰のためにある。'],
  library: ['写本は丁寧に扱ってくれよ。', 'ここには千年分の知恵が眠っている。'],
  shop: ['いい本が入ってるよ。', '高いが、値打ちはある。'],
  inn: ['ゆっくりしていきな。部屋は2階だ。', '書斎の机は好きに使っていいよ。', '旅の学者さんは大歓迎さ。'],
  bakery: ['焼きたてだよ！', '黒パンは腹持ちがいいよ。'], smith: ['剣でも胴着でも打ってやるよ。', '旅に出るなら身を守る物を持ちな。'],
  tavern: ['噂話なら一杯おごってからだ。', 'ここには何でも話が集まる。', '学者さん、喧嘩は外でやってくれよ。'],
  apothecary: ['具合が悪いなら薬湯を飲むといい。', 'この薬草はサレルノ渡りでね。'], bookbinder: ['古い本の山を探してごらん。掘り出し物があるかも。', '人手が足りない。手伝ってくれたら払うよ。'],
  stable: ['いい馬だろう？ 旅がずっと楽になる。', '馬があれば地図の旅が速くなるよ。'], bath: ['湯に浸かれば疲れも取れるよ。', '熱いから気をつけて。'], chapel: ['ここで祈る人は多いよ。', '静かに祈っておいき。'],
  folk: ['こんにちは。', 'いい天気だね。', '学者さんかい？', 'ここはいつも混んでるよ。'],
};
CMD.study = { get label() { return typeof labPlace === 'function' && ENG.inside && ENG.inside.B.type !== 'inn' ? 'ここで研究する（研究室）' : '書斎で研究する'; }, run: () => togglePanel('lab') };
CMD.rest = { label: '宿で休む（健康+27）', days: 30, run: () => rest() };
function roomCmds(B) { return B.type === 'inn' ? ['study', 'rest'] : B.b.cmds.concat(['univ', 'library', 'order', 'church', 'chapel'].includes(B.type) ? ['study'] : []); }

function buildRoom(B) {
  const D = ROOM_DEF[B.type] || ROOM_DEF.shop, reg = regionOf(ENG.town.id), south = ['ita', 'south', 'ibe', 'byz'].includes(reg);
  const R = rngOf('room' + ENG.town.id + B.b.id);
  const K = Math.max(1.2, Math.min(1.45, 16 / D.w)), sc = v => Math.round(v * K);
  const room = { B, w: sc(D.w), d: sc(D.d), objs: [], people: [], def: D, reg, wk: G.slot, K };
  room.floor = D.floor === 'wood' && south ? 'tile' : D.floor;
  room.wall = D.wall === 'stone' && reg === 'north' ? 'brick' : D.wall === 'stone' && reg === 'byz' ? 'byz' : D.wall === 'plaster' && reg === 'north' ? 'timber' : D.wall;
  room.occ = []; for (let y = 0; y < room.d; y++) room.occ.push(new Array(room.w).fill(null));
  room.exit = { x: Math.floor(room.w / 2), y: room.d - 1 };
  const put = (o) => { const F = FURN[o.type], [w, d] = F.prop ? [1, 1] : F.sz; o.w = w; o.d = d; if (o.x + w > room.w || o.y + d > room.d) return false; for (let y = o.y; y < o.y + d; y++) for (let x = o.x; x < o.x + w; x++) if (room.occ[y][x] || (x === room.exit.x && y >= room.exit.y - 1)) return false; if (F.block !== false) for (let y = o.y; y < o.y + d; y++) for (let x = o.x; x < o.x + w; x++) room.occ[y][x] = o; room.objs.push(o); return true; };
  roomCmds(B).forEach((k, i) => {
    const sp = D.spots[i] ? D.spots[i].map(sc) : [1 + (i * 3) % (room.w - 2), 1 + Math.floor(i / 3) * 3]; const M = CMD_OBJ[k] || ['desk', 'secular', '係の人'];
    const o = { type: M[0], x: sp[0], y: sp[1], v: D.cv || 0, cmd: k };
    if (k === 'teach' || k === 'pilgrim' || k === 'summa' || k === 'pray') o.v = 0;
    if (!put(o)) { for (let y = 1; y < room.d - 1 && !room.objs.includes(o); y++) for (let x = 1; x < room.w - 1 && !room.objs.includes(o); x++) { o.x = x; o.y = y; put(o); } }
    if (M[1] && room.objs.includes(o)) { const sx = o.x + o.w / 2, sy = o.type === 'throne' ? o.y + .9 : o.y - .4; o.staff = { look: lookOf(M[1], R), name: M[2], x: o.type === 'bed' ? o.x + 1.5 : sx, y: o.type === 'bed' ? o.y + .6 : Math.max(.45, sy), dir: 'down', fixed: true, talk: STAFF_TALK[B.type] || STAFF_TALK.folk }; if (o.type === 'throne') o.staff.sit = true; room.people.push(o.staff); }
  });
  D.decor.forEach(([type, x, y, v]) => put({ type, x: sc(x), y: sc(y), v: v === undefined ? Math.floor(R() * 3) : v }));
  // 広くなった分の飾り
  for (let i = 0; i < 3; i++) { const p = roomFree(room, R); const k = ['plant', 'barrel', 'candle', 'chest', 'sacks'][Math.floor(R() * 5)]; put({ type: k, x: Math.floor(p[0]), y: Math.floor(p[1]), v: 0 }); }
  // 客・学生など
  (D.extras || []).concat((D.extras || []).slice(0, 2)).forEach(k => { const p = roomFree(room, R); room.people.push({ look: lookOf(k, R), name: null, x: p[0], y: p[1], tx: p[0], ty: p[1], wait: R() * 4, walk: 0, dir: 'down', talk: STAFF_TALK.folk }); });
  roomNpcs(room);
  room.canvas = roomCanvas(room);
  return room;
}
function roomNpcs(room) {
  room.people = room.people.filter(p => !p.npc);
  ENG.town.npcs.filter(n => npcInB(n) === room.B.b.id).forEach(n => { const p = roomFree(room, Math.random); room.people.push({ npc: n.id, look: n.look, x: p[0], y: p[1], tx: p[0], ty: p[1], wait: 2 + Math.random() * 4, walk: 0, dir: 'down' }); });
  room.wk = G.slot;
}
function roomBlocked(room, x, y) { if (x < .25 || y < .25 || x > room.w - .25 || y > room.d - .05) return true; const o = room.occ[Math.floor(y)] && room.occ[Math.floor(y)][Math.floor(x)]; return !!o; }
function roomFree(room, R) { for (let i = 0; i < 200; i++) { const x = .6 + R() * (room.w - 1.2), y = 1.4 + R() * (room.d - 2.4); if (!roomBlocked(room, x, y) && !room.people.some(p => Math.hypot(p.x - x, p.y - y) < 1)) return [x, y]; } return [room.exit.x + .5, room.d - 1.5]; }

// 有名人が今週どこの建物にいるか
function npcInB(n) {
  if (!G || !ENG.town) return null;
  if (n.wk !== G.slot || n.wkT !== ENG.town.id) {
    n.wk = G.slot; n.wkT = ENG.town.id; n.inB = null;
    const d = D(n.id), t = ENG.town;
    const want = d.patron || d.pope ? ['palace', 'castle', 'court'] : d.stance === 'church' ? ['church', 'order', 'chapel', 'palace'] : d.stance === 'knight' ? ['castle', 'order', 'tavern'] : d.stance === 'secular' ? ['univ', 'library', 'tavern', 'bookbinder', 'palace'] : ['univ', 'library', 'tavern', 'bookbinder', 'church'];
    const R = rngOf(n.id + '|' + G.slot);
    if (R() < .5) { const Bs = t.blds.filter(B => !B.house && want.includes(B.type)); if (Bs.length) n.inB = Bs[Math.floor(R() * Bs.length)].b.id; }
  }
  return n.inB;
}

// ---------- 部屋の絵（床と奥の壁） ----------
const FLOORS = {
  wood: (wx, wy, n) => { const pl = Math.floor(wy * 3); const c = [C('#a87a4a'), C('#9a6e40'), C('#b48650')][(pl + Math.floor((wx + pl * .37) * .5)) % 3]; return (wy * 3) % 1 < .1 || ((wx + pl * .37) * .5) % 1 < .03 ? C('#6a4628') : (n < .05 ? mul(c, .92) : c); },
  tile: (wx, wy, n) => { const fx = (wx * 2) % 1, fy = (wy * 2) % 1; if (fx < .07 || fy < .07) return C('#e8d8b8'); const c = [C('#c8704a'), C('#bc6640'), C('#d07a52')][Math.floor(hsh(Math.floor(wx * 2), Math.floor(wy * 2), 4) * 3)]; return n < .05 ? mul(c, .9) : c; },
  stone: (wx, wy, n) => { const fx = (wx * 1.5) % 1, fy = (wy * 1.5 + (Math.floor(wx * 1.5) % 2) * .5) % 1; if (fx < .05 || fy < .05) return C('#8a8478'); const c = [C('#bab2a2'), C('#b0a898'), C('#c4bcac')][Math.floor(hsh(Math.floor(wx * 1.5), Math.floor(wy * 1.5 + (Math.floor(wx * 1.5) % 2) * .5), 5) * 3)]; return n < .06 ? mul(c, .93) : c; },
  checker: (wx, wy, n) => { const a = (Math.floor(wx * 1.5) + Math.floor(wy * 1.5)) % 2; const c = a ? C('#e8e2d4') : C('#5a4e48'); return n < .04 ? mul(c, .94) : c; },
  straw: (wx, wy, n) => (n < .2 ? C('#c8a858') : n < .35 ? C('#a88a48') : n > .9 ? C('#e0c878') : C('#b89a52')),
  dirt: (wx, wy, n) => (n < .1 ? C('#6a5438') : n > .9 ? C('#9a8058') : C('#86704c')),
};
const WALLTEX = {
  stone: (u, v) => { const row = Math.floor(v / 6), off = row % 2 ? 7 : 0; if (v % 6 === 0 || (u + off) % 14 === 0) return C('#8a8274'); const k = hsh(Math.floor((u + off) / 14), row, 3); return k < .3 ? C('#a49c8c') : k < .7 ? C('#aca494') : C('#b4ac9c'); },
  brick: (u, v) => { const row = Math.floor(v / 4), off = row % 2 ? 5 : 0; if (v % 4 === 0 || (u + off) % 10 === 0) return C('#7a4a3a'); return hsh(Math.floor((u + off) / 10), row, 2) < .4 ? C('#a85a44') : C('#b4644c'); },
  plaster: (u, v) => (v > WH - 8 && v < WH - 3 ? C('#6a4628') : u % 64 < 3 ? C('#6a4628') : hsh(u >> 2, v >> 2, 1) < .06 ? C('#e0d2b2') : C('#ece0c4')),
  timber: (u, v) => (v > WH - 8 && v < WH - 3 || v === 30 || v === 31 || u % 48 < 3 ? C('#56361e') : C('#efe2c2')),
  wood: (u, v) => (u % 8 === 0 ? C('#4a2e18') : v > WH - 8 && v < WH - 3 ? C('#3a2414') : [C('#7a5232'), C('#6e4a2c'), C('#865a36')][Math.floor(hsh(u >> 3, 1, 9) * 3)]),
  rich: (u, v) => (v < 34 ? ((u + v) % 6 === 0 ? C('#e0b84a') : (Math.floor(u / 8) + Math.floor(v / 8)) % 2 ? C('#9a2228') : C('#8a1c22')) : v < 37 ? C('#e0b84a') : WALLTEX.stone(u, v)),
  byz: (u, v) => (v > 40 ? ((u * 3 + v * 7) % 11 < 2 ? C('#f0d070') : C('#d8b048')) : v > 36 ? C('#8a3a2a') : WALLTEX.plaster(u, v)),
};
function roomCanvas(room) {
  const { w, d } = room, W = (w + d) * 16 + 24, H = (w + d) * 8 + WH + 40, ox = d * 16 + 12, oy = WH + 14;
  room.ox = ox; room.oy = oy; room.W = W; room.H = H;
  const b = new PB(W, H), P = (x, y, z = 0) => [ox + (x - y) * 16, oy + (x + y) * 8 - z];
  const F = FLOORS[room.floor] || FLOORS.wood, tex = WALLTEX[room.wall] || WALLTEX.stone;
  // 床
  for (let ty = 0; ty < d; ty++) for (let tx = 0; tx < w; tx++) {
    const [sx, sy] = P(tx, ty);
    for (let r = 0; r < 16; r++) { const hw = r < 8 ? (r + 1) * 2 : (16 - r) * 2; for (let c = -hw; c < hw; c++) { const gx = (c / 16 + r / 8) / 2, gy = (r / 8 - c / 16) / 2; b.px(sx + c, sy + r, F(tx + gx, ty + gy, hsh(sx + c, sy + r, 2))); } }
  }
  // 敷物
  const rug = room.def.rug; if (rug) { const [rx, ry, rw, rd, col] = rug.map((v, i) => (i < 4 ? Math.round(v * room.K) : v)); const cc = C(col); b.poly([P(rx + .1, ry, 0), P(rx + rw - .1, ry, 0), P(rx + rw - .1, ry + rd, 0), P(rx + .1, ry + rd, 0)], (x, y) => ((x + y * 2) % 9 === 0 ? C('#e0b84a') : cc)); }
  // 入口のマット
  const e = room.exit; b.poly([P(e.x + .1, e.y + .2), P(e.x + .9, e.y + .2), P(e.x + .9, e.y + 1), P(e.x + .1, e.y + 1)], (x, y) => ((x + y) % 4 === 0 ? C('#8a5a2a') : C('#b8823a')));
  // 奥の壁（右奥：y=0、左奥：x=0）
  const winAt = (u, len) => { const per = 96; const k = Math.floor(u / per), c = u - k * per; return (k * per + per / 2 < len - 20 && c > 34 && c < 62) ? (c - 34) : -1; };
  const drawWall = (len, base, shade, side) => {
    for (let u = 0; u < len; u++) for (let v = 0; v < WH; v++) {
      const [x, y] = base(u); let col = v < 4 ? C('#5a4a3a') : tex(u, v);
      const wu = winAt(u, len);
      if (wu >= 0 && v > 18 && v < 56 && room.def.win !== 'none') {
        const ww = 28, cx = wu - ww / 2, top = room.def.win === 'small' ? 46 : 52, bot = room.def.win === 'small' ? 30 : 20;
        const archY = top - Math.max(0, (cx * cx) / 22);
        if (v >= bot && v <= archY) { col = room.def.win === 'stained' ? [C('#c43a3a'), C('#3a6ac4'), C('#e8c040'), C('#3a9a5a')][(Math.floor(v / 4) + Math.floor(wu / 4)) % 4] : (Math.abs(cx) < 1 || (room.def.win === 'small' && Math.abs(v - (bot + archY) / 2) < 1) ? C('#3a2a1a') : (v > archY - 6 ? C('#d8eef6') : C('#9ccbe2'))); if (Math.abs(cx) > ww / 2 - 2 || v === bot) col = C('#4a3a2a'); }
        else if (v >= bot - 2 && v <= archY + 2 && Math.abs(cx) <= ww / 2 + 1) col = mul(tex(u, v), .75);
      }
      if (room.def.banner && !(wu >= 0) && u % 96 > 8 && u % 96 < 18 && v > 26 && v < 54) { const bc = C(room.def.banner); col = v < 30 ? C('#e0b84a') : (u % 96 === 9 || u % 96 === 17) ? mul(bc, .8) : (v < 50 || Math.abs(u % 96 - 13) < 54 - v) ? bc : col; if (v > 36 && v < 44 && u % 96 > 11 && u % 96 < 15) col = C('#e0b84a'); }
      b.px(x, y - v, shade ? mul(col, shade) : col);
    }
    // 壁の上の縁
    for (let u = 0; u < len; u++) { const [x, y] = base(u); b.px(x, y - WH, C('#3a2818')); b.px(x, y - WH + 1, C('#5a4030')); }
  };
  drawWall(w * 32, u => P(u / 32, 0), 1, 'R');
  drawWall(d * 32, u => P(0, d - u / 32), .82, 'L');
  // 床の切り口（手前）
  for (let x = 0; x <= w * 32; x++) { const p = P(x / 32, d); for (let k = 0; k < 6; k++) b.px(p[0], p[1] + k, k === 0 ? C('#3a2818') : C('#5a4030')); }
  for (let y = 0; y <= d * 32; y++) { const p = P(w, y / 32); for (let k = 0; k < 6; k++) b.px(p[0], p[1] + k, k === 0 ? C('#3a2818') : C('#4a3424')); }
  return b.canvas();
}

// ---------- 入る・出る・歩く ----------
function enterRoom(B) {
  const key = B.b.id + '|' + seasonOf();
  ENG.rooms = ENG.rooms || {}; const t = ENG.town; t.rooms = t.rooms || {};
  const room = t.rooms[key] || (t.rooms[key] = buildRoom(B));
  if (room.wk !== G.slot) roomNpcs(room);
  ENG.inside = { B, room, pos: { x: room.exit.x + .5, y: room.d - .55 }, dir: 'up', path: null, then: null };
  ENG.keys = {}; ENG.prompt = null; HUDSIG = '';
  G.flags.entered = true;
  toast(`${B.b.name}に入った`);
  render();
}
function leaveBuilding() {
  const I = ENG.inside; if (!I) return; ENG.inside = null; ENG.prompt = null;
  const B = I.B; ENG.pos = B.side === 'L' ? { x: B.door.x + .5, y: B.door.y + .95 } : { x: B.door.x + .95, y: B.door.y + .5 };
  ENG.dir = 'down'; TV.path = null; HUDSIG = ''; render();
}
function roomIso(x, y) { const r = ENG.inside.room, rx = Math.round((470 - r.W) / 2) + 48, ry = Math.round((AH - r.H) / 2) + 14; return [rx + r.ox + (x - y) * 16, ry + r.oy + (x + y) * 8]; }
function roomWalkTo(x, y, then) {
  const I = ENG.inside, r = I.room, S = Math.max(r.w, r.d) + 1;
  const tb = { S, T: null }; const blocked = (xx, yy) => roomBlocked(r, xx, yy);
  const path = findPathFn(S, blocked, I.pos.x, I.pos.y, x, y);
  if (path) { I.path = path; I.then = then || null; } else if (then) then();
}
function findPathFn(S, blocked, sx, sy, gx, gy) {
  const key = (x, y) => y * S + x, start = [Math.floor(sx), Math.floor(sy)], goal = [Math.floor(gx), Math.floor(gy)];
  const ok = (x, y) => x >= 0 && y >= 0 && x < S && y < S && (!blocked(x + .5, y + .5) || (x === goal[0] && y === goal[1]));
  const prev = new Map(), q = [start]; prev.set(key(...start), null);
  while (q.length) { const [x, y] = q.shift(); if (x === goal[0] && y === goal[1]) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const nx = x + dx, ny = y + dy, k = key(nx, ny); if (prev.has(k) || !ok(nx, ny)) continue; if (dx && dy && (!ok(x + dx, y) || !ok(x, y + dy))) continue; prev.set(k, [x, y]); q.push([nx, ny]); } }
  if (!prev.has(key(...goal))) return null;
  const path = []; let c = goal; while (c) { path.unshift([c[0] + .5, c[1] + .5]); c = prev.get(key(...c)); }
  path.shift(); if (path.length) path[path.length - 1] = [gx, gy]; return path;
}
function objFront(o) { const ex = o.type === 'throne' ? o.x + 1 : o.x + o.w / 2, ey = o.y + o.d + .45; return [ex, ey]; }
function roomGoToObj(i) { const I = ENG.inside; if (!I) return; const o = I.room.objs.filter(o => o.cmd)[i]; if (!o) return; const [x, y] = objFront(o); roomWalkTo(x, y, () => { I.dir = 'up'; useObj(o); }); }
function roomGoToNpc(id) { const I = ENG.inside; if (!I) return; const p = I.room.people.find(p => p.npc === id); if (!p) return openNpc(id); roomWalkTo(p.x, p.y + .7, () => openNpc(id)); }
function useObj(o) {
  const c = CMD[o.cmd]; if (!c) return;
  if (o.cmd === 'study') return togglePanel('lab');
  FX.cmd = o.cmd; watchAct(); c.run(); render();
}
// 何か行動したら1週間たつ（時間のかからない命令にも1週を足す）
let PEND = null;
function snapP() { const p = G.p; return JSON.stringify([p.money, p.fame, p.health, p.items, p.guards, p.church, p.susp, p.rank, p.patron, p.horse, p.armor, p.lawyer, p.stats, G.npcs]); }
function watchAct() { if (G && !G.over) PEND = { slot: timeKey(), snap: snapP() }; }
function pendTick() {
  if (!PEND || !G) return; if (!$('#modal').classList.contains('hidden') || Q.length) return;
  const P = PEND; PEND = null;
  if (!G.over && timeKey() === P.slot && snapP() !== P.snap) { advance(10); }
}
function talkStaff(s) { const L = s.talk || STAFF_TALK.folk; s.say = L[Math.floor(Math.random() * L.length)]; s.sayT = 3.5; }
function updateRoom(dt) {
  const I = ENG.inside, r = I.room;
  if (r.wk !== G.slot) roomNpcs(r);
  // 人々
  r.people.forEach(p => {
    if (p.sayT > 0) p.sayT -= dt;
    if (p.fixed) { p.walk = 0; const dx = I.pos.x - p.x, dy = I.pos.y - p.y; if (Math.hypot(dx, dy) < 3 && !p.sit) { const sx = dx - dy, sy = dx + dy; p.dir = Math.abs(sx) > Math.abs(sy) * 1.2 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up'); } return; }
    if (p.wait > 0) { p.wait -= dt; p.walk = 0; return; }
    const dx = p.tx - p.x, dy = p.ty - p.y, l = Math.hypot(dx, dy);
    if (l < .1) { p.wait = 2 + Math.random() * 5; const n = roomFree(r, Math.random); p.tx = n[0]; p.ty = n[1]; return; }
    const nx = p.x + dx / l * .9 * dt, ny = p.y + dy / l * .9 * dt; if (roomBlocked(r, nx, ny)) { p.tx = p.x; p.ty = p.y; p.wait = 1; return; }
    p.x = nx; p.y = ny; p.walk += dt * 6; const sx = dx - dy, sy = dx + dy; p.dir = Math.abs(sx) > Math.abs(sy) * 1.2 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up');
  });
  if (Math.random() < dt * .2) { const c = r.people.filter(p => !p.npc && !p.name && !(p.sayT > 0)); if (c.length) talkStaff(c[Math.floor(Math.random() * c.length)]); }
  // 主人公
  let dir = null; const k = ENG.keys; let ix = 0, iy = 0;
  if (k['a'] || k['arrowleft']) ix -= 1; if (k['d'] || k['arrowright']) ix += 1; if (k['w'] || k['arrowup']) iy -= 1; if (k['s'] || k['arrowdown']) iy += 1;
  if (ix || iy) { I.path = null; const gx = (ix / 16 + iy / 8) / 2, gy = (iy / 8 - ix / 16) / 2, l = Math.hypot(gx, gy); dir = [gx / l, gy / l]; }
  else if (I.path && I.path.length) { const [px, py] = I.path[0], dx = px - I.pos.x, dy = py - I.pos.y, l = Math.hypot(dx, dy); if (l < .1) { I.path.shift(); if (!I.path.length) { I.path = null; const f = I.then; I.then = null; if (f) f(); return; } } else dir = [dx / l, dy / l]; }
  ENG.moving = false;
  if (dir) {
    const sp = 3.2 * dt; let { x, y } = I.pos; const nx = x + dir[0] * sp, ny = y + dir[1] * sp;
    const exitZone = Math.floor(nx) === r.exit.x && ny > r.d - .3;
    if (exitZone && !I.path) { leaveBuilding(); return; }
    if (!roomBlocked(r, nx, ny)) { x = nx; y = ny; } else if (!roomBlocked(r, nx, y)) x = nx; else if (!roomBlocked(r, x, ny)) y = ny; else if (I.path) I.path = null;
    if (x !== I.pos.x || y !== I.pos.y) { ENG.moving = true; ENG.walk += dt * 9; ENG.movedTotal += Math.hypot(x - I.pos.x, y - I.pos.y) * 20; const sx = dir[0] - dir[1], sy = dir[0] + dir[1]; I.dir = Math.abs(sx) > Math.abs(sy) * 1.2 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up'); }
    I.pos = { x, y };
  }
  // 近くのもの
  let pr = null, best = 1.45;
  r.people.forEach(p => { const dd = Math.hypot(p.x - I.pos.x, p.y - I.pos.y); if (dd < best) { best = dd; pr = p.npc ? { type: 'npc', id: p.npc, text: `${D(p.npc).name}に話しかける` } : { type: 'staff', s: p, text: `${p.name || '町の人'}と話す` }; } });
  r.objs.filter(o => o.cmd).forEach(o => { const cx = clamp(I.pos.x, o.x, o.x + o.w), cy = clamp(I.pos.y, o.y, o.y + o.d), dd = Math.hypot(cx - I.pos.x, cy - I.pos.y); if (dd < Math.min(best, 1.1) + .01) { best = dd; pr = { type: 'obj', o, text: CMD[o.cmd].label }; } });
  if (!pr && Math.floor(I.pos.x) === r.exit.x && I.pos.y > r.d - 1.2) pr = { type: 'exit', text: '外に出る' };
  ENG.prompt = pr;
}
function drawRoom(X) {
  const I = ENG.inside, r = I.room;
  X.fillStyle = '#1e140e'; X.fillRect(0, 0, AW, AH);
  const o0 = roomIso(0, 0); X.drawImage(r.canvas, o0[0] - r.ox, o0[1] - r.oy);
  const items = [];
  r.objs.forEach(o => items.push({ k: o.x + o.w + o.y + o.d - .5, draw: () => { const s = furnSprite(o.type, o.v); const p = roomIso(o.x + o.w / 2, o.y + o.d / 2); X.drawImage(s.c, Math.round(p[0] - s.ax), Math.round(p[1] - s.ay)); } }));
  const fr = (w, m) => (m ? (Math.floor(w) % 4 === 1 ? 1 : Math.floor(w) % 4 === 3 ? 2 : 0) : 0);
  r.people.forEach(p => items.push({ k: p.x + p.y + .3, draw: () => { const q = roomIso(p.x, p.y); drawChar(X, q[0], q[1] - (p.sit ? 6 : 0), p.look, p.dir, fr(p.walk, p.walk > 0)); } }));
  items.push({ k: I.pos.x + I.pos.y + .3, draw: () => { const q = roomIso(I.pos.x, I.pos.y); drawChar(X, q[0], q[1], playerLook(), I.dir, fr(ENG.walk, ENG.moving)); } });
  items.sort((a, b) => a.k - b.k).forEach(i => i.draw());
  // 窓からの光
  X.save(); X.globalCompositeOperation = 'lighter';
  for (let u = 48; u < r.w * 32 - 20; u += 96) { const a = roomIso(u / 32 - .3, 0), b2 = roomIso(u / 32 + .3, 0); X.fillStyle = r.def.win === 'stained' ? 'rgba(255,200,170,.07)' : 'rgba(255,240,200,.08)'; X.beginPath(); X.moveTo(a[0], a[1] - 50); X.lineTo(b2[0], b2[1] - 50); const c = roomIso(u / 32 + .9, 3.2), d = roomIso(u / 32 + .1, 3.2); X.lineTo(c[0], c[1]); X.lineTo(d[0], d[1]); X.fill(); }
  r.objs.filter(o => o.type === 'candle' || o.type === 'hearth' || o.type === 'forge' || o.type === 'oven').forEach(o => { const p = roomIso(o.x + o.w / 2, o.y + o.d / 2), rr2 = o.type === 'candle' ? 26 : 48, f = .85 + Math.sin(ENG.t * 9 + o.x) * .08; const g = X.createRadialGradient(p[0], p[1] - 16, 0, p[0], p[1] - 16, rr2); g.addColorStop(0, `rgba(255,170,80,${.28 * f})`); g.addColorStop(1, 'rgba(255,150,60,0)'); X.fillStyle = g; X.fillRect(p[0] - rr2, p[1] - 16 - rr2, rr2 * 2, rr2 * 2); });
  X.restore();
  // ほこり
  for (let i = 0; i < 14; i++) { const p = roomIso((hsh(i, 1) * r.w + ENG.t * .05 * (i % 3 + 1)) % r.w, hsh(i, 2) * r.d); X.fillStyle = 'rgba(255,240,210,.35)'; X.fillRect(p[0] | 0, (p[1] - 20 - Math.sin(ENG.t + i) * 8) | 0, 1, 1); }
  // 道しるべ
  if (I.path && I.path.length) { const g = I.path[I.path.length - 1], p = roomIso(g[0], g[1]); X.strokeStyle = 'rgba(255,250,220,.9)'; X.lineWidth = 1; X.beginPath(); X.ellipse(p[0], p[1], 7 + Math.sin(ENG.t * 6), 3.5, 0, 0, 7); X.stroke(); }
}
function drawRoomLabels(M) {
  const I = ENG.inside, r = I.room, S = 2, F = '"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif';
  M.textAlign = 'center';
  // 使える物の札
  r.objs.filter(o => o.cmd).forEach(o => {
    const p = roomIso(o.x + o.w / 2, o.y + o.d / 2), s = furnSprite(o.type, o.v), x = p[0] * S, y = (p[1] - s.ay) * S - 14;
    const txt = CMD[o.cmd].label.replace(/（.*?）/g, ''); M.font = `bold 15px ${F}`; const w = M.measureText(txt).width + 34;
    const near = ENG.prompt && ENG.prompt.o === o;
    M.fillStyle = near ? 'rgba(200,140,40,.95)' : 'rgba(255,248,230,.92)'; rr(M, x - w / 2, y - 26, w, 26, 13); M.fill(); M.strokeStyle = '#8a6440'; M.lineWidth = 2; M.stroke();
    M.fillStyle = near ? '#fff' : '#5a3a1e'; M.fillText(txt, x + 8, y - 8);
    M.fillStyle = near ? '#fff' : '#c8902a'; M.beginPath(); M.arc(x - w / 2 + 14, y - 13, 6, 0, 7); M.fill();
  });
  // 人の名札・ふきだし
  r.people.forEach(p => {
    const q = roomIso(p.x, p.y), x = q[0] * S, y = q[1] * S - (p.sit ? 12 : 0);
    if (p.npc) { const d = D(p.npc); M.font = `bold 15px ${F}`; const w = M.measureText(d.name).width + 22; M.fillStyle = 'rgba(255,253,246,.95)'; rr(M, x - w / 2, y - 98, w, 24, 12); M.fill(); M.strokeStyle = STANCE[d.stance].color; M.lineWidth = 3; M.stroke(); M.fillStyle = '#3a2412'; M.fillText(d.name, x, y - 80); }
    else if (p.name) { M.font = `bold 13px ${F}`; const w = M.measureText(p.name).width + 18; M.fillStyle = 'rgba(60,36,18,.82)'; rr(M, x - w / 2, y - 94, w, 21, 10); M.fill(); M.fillStyle = '#fff3d6'; M.fillText(p.name, x, y - 79); }
    if (p.say && p.sayT > 0) { M.font = `bold 16px ${F}`; const w = M.measureText(p.say).width + 24; M.globalAlpha = Math.min(1, p.sayT * 2); M.fillStyle = '#fffdf6'; M.strokeStyle = '#8a6440'; M.lineWidth = 2; rr(M, x - w / 2, y - 140, w, 32, 10); M.fill(); M.stroke(); M.fillStyle = '#3a2412'; M.fillText(p.say, x, y - 118); M.globalAlpha = 1; }
  });
  // 出口
  const e = roomIso(r.exit.x + .5, r.d), ex = e[0] * S, ey = e[1] * S + 22; M.font = `bold 14px ${F}`; M.fillStyle = 'rgba(60,36,18,.85)'; rr(M, ex - 44, ey - 2, 88, 24, 12); M.fill(); M.fillStyle = '#fff3d6'; M.fillText('▼ 出口', ex, ey + 15);
}
function roomClick(ax, ay) {
  const I = ENG.inside, r = I.room;
  const hp = r.people.find(p => { const q = roomIso(p.x, p.y); return Math.abs(q[0] - ax) < 9 && ay > q[1] - 34 && ay < q[1] + 2; });
  if (hp) { roomWalkTo(hp.x, hp.y + .7, () => { if (hp.npc) openNpc(hp.npc); else talkStaff(hp); }); return; }
  const ho = r.objs.filter(o => o.cmd).find(o => { const s = furnSprite(o.type, o.v), p = roomIso(o.x + o.w / 2, o.y + o.d / 2); return ax > p[0] - s.ax && ax < p[0] - s.ax + s.c.width && ay > p[1] - s.ay && ay < p[1] - s.ay + s.c.height; });
  if (ho) { const [x, y] = objFront(ho); roomWalkTo(x, y, () => { I.dir = 'up'; useObj(ho); }); return; }
  const o0 = roomIso(0, 0), wx = ax - o0[0], wy = ay - o0[1], gx = (wx / 16 + wy / 8) / 2, gy = (wy / 8 - wx / 16) / 2;
  if (Math.floor(gx) === r.exit.x && gy > r.d - 1.3 && gy < r.d + 1.5) { roomWalkTo(r.exit.x + .5, r.d - .5, () => leaveBuilding()); return; }
  if (gx > 0 && gy > 0 && gx < r.w && gy < r.d && !roomBlocked(r, gx, gy)) roomWalkTo(gx, gy);
}
