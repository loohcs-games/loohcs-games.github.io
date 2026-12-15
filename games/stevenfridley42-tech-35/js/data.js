'use strict';
// ===== 基本の定数 =====
const TW = 64, TH = 32, ZS = 39;         // タイルの幅・高さ、高さ1あたりのピクセル
const MAP_W = 100, MAP_H = 100;
const WPAD = 70, WU0 = -WPAD, WV0 = -WPAD, WU1 = MAP_W + WPAD, WV1 = MAP_H + WPAD;   // 地図の外にも世界が続く
const DAY_SEC = 1.6;                     // ×1 のとき 1日あたりの秒数
const YEAR_DAYS = 360, MONTH_DAYS = 30;
const SHADOW_DIR = [1.05, -0.38];        // 太陽は西南西。影は東（画面右）へ

// ===== 乱数・ノイズ =====
function hash2(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177 | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function smooth(t) { return t * t * (3 - 2 * t); }
function vnoise(x, y, s = 0, period = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = smooth(x - xi), yf = smooth(y - yi);
  const w = (a) => period ? ((a % period) + period) % period : a;
  const a = hash2(w(xi), w(yi), s), b = hash2(w(xi + 1), w(yi), s);
  const c = hash2(w(xi), w(yi + 1), s), d = hash2(w(xi + 1), w(yi + 1), s);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
}
function fbm(x, y, s = 0, oct = 4, period = 0) {
  let v = 0, amp = 0.5, f = 1, tot = 0;
  for (let i = 0; i < oct; i++) {
    v += amp * vnoise(x * f, y * f, s + i * 17, period ? period * f : 0);
    tot += amp; amp *= 0.5; f *= 2;
  }
  return v / tot;
}
let _seed = 12345;
function rnd() { _seed = (_seed * 1664525 + 1013904223) >>> 0; return _seed / 4294967296; }
function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }

// ===== 地形 =====
const T = { DESERT: 0, PLATEAU: 1, BEDROCK: 2, FLOOD: 3, RIVER: 4, CANAL: 5, EAST: 6 };
const T_NAME = ['低い砂漠', 'ギザ台地', '石灰岩の岩盤', '氾濫原（黒い土）', 'ナイル川', '運河と船だまり', '東岸'];

function edgeX(v) { return 22.6 + 1.5 * Math.sin(v * 0.13 + 0.5) + 0.7 * Math.sin(v * 0.37 + 2); }
function floodStart(v) { return 40.6 + 1.8 * Math.sin(v * 0.09 + 1.2) + 0.7 * Math.sin(v * 0.31); }
function riverStart(v) { return 56.4 + 2.2 * Math.sin(v * 0.07 + 0.3) + 0.6 * Math.sin(v * 0.23 + 1); }
function riverEnd(v) { return riverStart(v) + 7.2 + 0.8 * Math.sin(v * 0.17 + 2); }
function eastEdge(v) { return riverEnd(v) + 13 + 2.5 * Math.sin(v * 0.06 + 1) + 0.8 * Math.sin(v * 0.21); }
// 運河と船だまり
const CANAL = { v0: 39.3, v1: 41.0, u0: 34.5 };
const BASIN = { u0: 30.6, u1: 36.4, v0: 37.2, v1: 43.0 };
function inCanal(u, v) {
  if (u >= BASIN.u0 && u <= BASIN.u1 && v >= BASIN.v0 && v <= BASIN.v1) return true;
  return v >= CANAL.v0 && v <= CANAL.v1 && u >= CANAL.u0 && u <= riverStart(v) + 0.5;
}
// ピラミッド
const PYR = { u0: 5, v0: 16, size: 14, layers: 40, height: 8.94 };
PYR.cu = PYR.u0 + PYR.size / 2; PYR.cv = PYR.v0 + PYR.size / 2;
const RAMP = { u0: 11, u1: 13, slope: 3.0 };     // 傾斜路：高さ1あたり長さ3
const RESERVE = [{ u0: 2, v0: 13, u1: 21, v1: 32 }, { u0: 10, v0: 32, u1: 14, v1: 62 }];
function inReserve(u, v) { return RESERVE.some(r => u >= r.u0 && u < r.u1 && v >= r.v0 && v < r.v1); }

function terrainAt(u, v) {
  if (u < 0 || v < 0 || u >= MAP_W || v >= MAP_H) return -1;
  return terrainRaw(u, v);
}
function terrainRaw(u, v) {
  const cu = u + 0.5, cv = v + 0.5;
  const inMap = u >= 0 && v >= 0 && u < MAP_W && v < MAP_H;
  if (cu < edgeX(cv)) {
    if (inMap && cv >= 33 && cv <= 60 && !inReserve(u, v) && cu < edgeX(cv) - 1.2 && cu > 1.5) return T.BEDROCK;
    return T.PLATEAU;
  }
  if (inMap && inCanal(cu, cv)) return T.CANAL;
  if (cu < floodStart(cv)) return T.DESERT;
  if (cu < riverStart(cv)) return T.FLOOD;
  if (cu < riverEnd(cv)) return T.RIVER;
  if (cu < eastEdge(cv)) return T.FLOOD;
  return T.DESERT;
}
function elevAt(u, v) { return (u + 0.5) < edgeX(v + 0.5) ? 1 : 0; }
// 氾濫原の「低さ」 0=川べり 1=砂漠ぎわ
function lowness(u, v) {
  const cv = v + 0.5, cu = u + 0.5;
  const rs = riverStart(cv), fs = floodStart(cv), n = (fbm(u * 0.25, v * 0.25, 9, 2) - 0.5) * 0.12;
  const re = riverEnd(cv);
  if (cu > re) return (cu - re) / (eastEdge(cv) - re) + n;
  return (rs - cu) / (rs - fs) + n;
}
function floodEdgeE(v, level) {
  const re = riverEnd(v), ee = eastEdge(v);
  return re + level * (ee - re) * (1 + (fbm(5.3, v * 0.25, 9, 2) - 0.5) * 0.12);
}
function floodEdgeU(v, level) {
  const rs = riverStart(v), fs = floodStart(v);
  return rs - level * (rs - fs) * (1 + (fbm(3.1, v * 0.25, 9, 2) - 0.5) * 0.12);
}

// ===== 資源 =====
const RES = {
  grain:   { name: '穀物', unit: '袋', icon: '🌾', desc: '大麦とエンマー小麦。パンとビールの原料になる。' },
  bread:   { name: 'パン', unit: '個', icon: '🍞', desc: '1人1日1個。足りないと病気になり、人が逃げる。' },
  beer:    { name: 'ビール', unit: '壺', icon: '🍺', desc: '1人1日1壺。とろりとした栄養源で、労働者の給料でもあった。足りないと士気が落ちる。' },
  fish:    { name: '干し魚', unit: '匹', icon: '🐟', desc: 'ナイルの魚。パンの代わりに食べられる（パンの3割まで）。' },
  bricks:  { name: '日干しレンガ', unit: '山', icon: '🧱', desc: 'ナイルの泥とわらで作る。建物と傾斜路に使う。' },
  copper:  { name: '銅', unit: 'デベン', icon: '🟤', desc: 'シナイ半島から船で運ぶ。銅のたがねの材料。' },
  tools:   { name: '銅のたがね', unit: '本', icon: '🔨', desc: '石切りで使うとすぐすり減る。無いと石切りが3割の速さに落ちる。' },
  wood:    { name: '杉材', unit: '本', icon: '🪵', desc: 'エジプトには大木がない。レバノンのビブロスから船で運ぶ。' },
  sledges: { name: 'ソリ', unit: '台', icon: '🛷', desc: '石を載せて20人で引く。木工所で作り、使うとすり減る。' },
  stone:   { name: '石灰岩ブロック', unit: '個', icon: '🪨', desc: 'ギザ台地で切り出す核石。1個 約2.5トン。' },
  casing:  { name: 'トゥーラ化粧石', unit: '個', icon: '⬜', desc: '川向こうトゥーラの真っ白な石灰岩。ピラミッドの外側を覆う。' },
  granite: { name: 'アスワン花崗岩', unit: '本', icon: '🟥', desc: '南のアスワンから運ぶ赤い花崗岩の梁。王の間に使う。' },
};
const RES_ORDER = ['grain', 'bread', 'beer', 'fish', 'bricks', 'copper', 'tools', 'wood', 'sledges', 'stone', 'casing', 'granite'];

// ===== 仕事の分類 =====
const CATS = {
  food:    { name: '食べ物', desc: '畑・漁・パン・ビール' },
  build:   { name: '建てる', desc: '新しい建物の工事' },
  craft:   { name: '材料', desc: 'レンガ・銅・木工・港' },
  care:    { name: '暮らし', desc: '医者・神官' },
  pyramid: { name: 'ピラミッド', desc: '石切り・運搬・積み上げ・傾斜路' },
};
const CAT_ORDER = ['food', 'build', 'craft', 'care', 'pyramid'];

// ===== 建物 =====
// zone: land=砂漠か台地 / flood=氾濫原 / bedrock=岩盤 / shore=水辺（川か運河に接する）
const B = {
  house: { name: '日干しレンガの家並み', w: 2, h: 2, cost: { bricks: 40 }, days: 8, zone: 'land', housing: 20, menu: 'live', hgt: 0.9,
    desc: '泥レンガで建てた平屋根の家が寄り集まった一角。20人が住める。屋根の上は物干しと寝床にもなる。' },
  barracks: { name: '労働者の宿舎', w: 4, h: 2, cost: { bricks: 120, wood: 10 }, days: 16, zone: 'land', camp: 150, menu: 'live', hgt: 1.0,
    desc: '長い回廊式の宿舎。増水期に国中から来る賦役の労働者150人が寝泊まりする。ギザで実際に見つかった「労働者の町」がモデル。' },
  field: { name: '畑', w: 3, h: 3, cost: {}, days: 3, zone: 'flood', jobs: 10, cat: 'food', menu: 'food', hgt: 0,
    desc: '氾濫原の黒い土の畑。増水で水をかぶった所だけ実る。ペレトに種まき、シェムウに刈り入れ。' },
  fisher: { name: '漁師の小屋', w: 2, h: 2, cost: { bricks: 15 }, days: 5, zone: 'shore', jobs: 4, cat: 'food', menu: 'food', hgt: 0.6,
    desc: 'パピルスの小舟と網でナイルの魚をとり、干し魚にする。増水期はよく獲れる。' },
  bakery: { name: 'パン焼き場', w: 2, h: 2, cost: { bricks: 50 }, days: 8, zone: 'land', jobs: 6, cat: 'food', menu: 'food', hgt: 0.7,
    desc: '石臼で粉をひき、つり鐘形の土の型でパンを焼く。1人1日60個。穀物1袋からパン20個。' },
  brewery: { name: 'ビール醸造所', w: 2, h: 2, cost: { bricks: 50 }, days: 8, zone: 'land', jobs: 6, cat: 'food', menu: 'food', hgt: 0.7,
    desc: '半焼きのパンを水に浸して発酵させる、古代エジプトのビール。1人1日60壺。穀物1袋から20壺。' },
  granary: { name: '穀物倉', w: 3, h: 3, cost: { bricks: 90, wood: 6 }, days: 12, zone: 'land', store: 15000, menu: 'food', hgt: 1.3,
    desc: '丸屋根の円筒形サイロが並ぶ倉。穀物を15000袋たくわえる。倉が足りないと、あふれた穀物は腐る。' },
  brickworks: { name: 'レンガ作り場', w: 3, h: 2, cost: {}, days: 4, zone: 'land', jobs: 8, cat: 'craft', menu: 'craft', hgt: 0.3,
    desc: 'ナイルの泥にわらを混ぜて型に詰め、天日で乾かす。1人1日1.2山。' },
  coppersmith: { name: '銅の工房', w: 2, h: 2, cost: { bricks: 40 }, days: 8, zone: 'land', jobs: 6, cat: 'craft', menu: 'craft', hgt: 0.8,
    desc: '炉に吹き管で息を吹きこみ、銅を溶かしてたがねを作る・研ぐ。銅1からたがね1。1人1日0.8本。' },
  carpentry: { name: '木工所', w: 3, h: 2, cost: { bricks: 40 }, days: 8, zone: 'land', jobs: 8, cat: 'craft', menu: 'craft', hgt: 0.6,
    desc: '杉材から石運びのソリを作る。ソリ1台に杉材8本。' },
  harbor: { name: '港', w: 3, h: 3, cost: { bricks: 60, wood: 10 }, days: 14, zone: 'shore', jobs: 12, cat: 'craft', menu: 'craft', hgt: 0.8,
    desc: '石を敷いた船着き場。銅・杉材・化粧石・花崗岩を穀物と引きかえに取り寄せる。人手が少ないと荷下ろしが遅れる。' },
  quarry: { name: '石切り場', w: 4, h: 4, cost: { tools: 20 }, days: 10, zone: 'bedrock', jobs: 120, cat: 'pyramid', menu: 'pyr', hgt: 0.2,
    desc: '台地の岩盤に溝を掘り、木のくさびと銅のたがねで石灰岩のブロックを切り出す。1人1日0.25個。たがねを使う。' },
  physician: { name: '医者の家', w: 2, h: 2, cost: { bricks: 40 }, days: 8, zone: 'land', jobs: 3, cat: 'care', menu: 'life', hgt: 0.7,
    desc: '骨折やけがの手当てをする。医者1人で400人ほどを診られる。ギザの労働者の骨には治療のあとが残っている。' },
  shrine: { name: '祠', w: 2, h: 2, cost: { bricks: 30, casing: 40 }, days: 10, zone: 'land', jobs: 2, cat: 'care', menu: 'life', hgt: 1.0,
    desc: '白い石灰岩の小さな祠。神官がいると人々の心が落ち着く（1つで500人ほど）。' },
  palms: { name: 'ナツメヤシの木立', w: 1, h: 1, cost: {}, days: 2, zone: 'land', menu: 'life', hgt: 1.5, decor: true,
    desc: '木陰とナツメヤシの実。村の近くにあると少し気分がよくなる。' },
};
const MENU = [
  { key: 'live', name: '住まい' },
  { key: 'food', name: '食べ物' },
  { key: 'craft', name: '材料' },
  { key: 'pyr', name: 'ピラミッド' },
  { key: 'life', name: '暮らし' },
];

// ===== 港の注文 =====
const ORDERS = {
  copper:  { name: '銅（シナイ）', amount: 120, cost: 500, days: 40, flood: 30, desc: 'シナイ半島の鉱山からの銅。' },
  wood:    { name: '杉材（ビブロス）', amount: 60, cost: 700, days: 60, flood: 50, desc: 'レバノン杉。海を越えて運ばれる。' },
  casing:  { name: 'トゥーラ化粧石', amount: 4000, cost: 400, days: 16, flood: 7, desc: '川向こうの石切り場から。増水期は船が台地のすぐ下まで来られる。' },
  granite: { name: 'アスワン花崗岩', amount: 40, cost: 900, days: 50, flood: 28, desc: '900kmも南から、川を下って運ぶ巨大な梁。' },
};

// ===== ピラミッドの数字 =====
const TOTAL_CORE = 2300000, TOTAL_CASING = 144000;
const LAYER = [];
(function () {
  const N = PYR.layers; let s1 = 0, s2 = 0;
  for (let i = 0; i < N; i++) { const f = 1 - i / N; s1 += f * f; s2 += f; }
  for (let i = 0; i < N; i++) {
    const f = 1 - i / N;
    LAYER.push({
      core: Math.round(TOTAL_CORE * f * f / s1),
      casing: Math.round(TOTAL_CASING * f / s2),
      granite: (i >= 12 && i <= 14) ? 40 : 0,
      ramp: 120 + 18 * i,          // 傾斜路を1段上げる 人・日
      rampBricks: 30 + 6 * i,
    });
  }
})();
const SURVEY_WORK = 5000;      // 測量・整地 人・日
const CAP_WORK = 600;          // 頂上石
const POLISH_WORK = 30000;     // 化粧石の仕上げと傾斜路の撤去

const LAYER_NOTE = {
  0: '最下段。いちばん大きく、石の量も最大。',
  12: '王の間の高さ。アスワン花崗岩の梁が必要。',
  13: '王の間の上の「重量軽減の間」。花崗岩の梁が必要。',
  14: '重量軽減の間の上部。花崗岩の梁が必要。',
  20: 'ここで高さの半分。石の量では85％以上を積み終えている。',
  39: '最上段。この上に頂上石（ピラミディオン）を据える。',
};
const MONTH_NAMES = ['アケト 第1月', 'アケト 第2月', 'アケト 第3月', 'アケト 第4月',
  'ペレト 第1月', 'ペレト 第2月', 'ペレト 第3月', 'ペレト 第4月',
  'シェムウ 第1月', 'シェムウ 第2月', 'シェムウ 第3月', 'シェムウ 第4月'];
const SEASON = [
  { name: 'アケト', jp: '増水期', color: '#3f86a8' },
  { name: 'ペレト', jp: '種まき期', color: '#5d9a47' },
  { name: 'シェムウ', jp: '収穫期', color: '#c99a32' },
];
