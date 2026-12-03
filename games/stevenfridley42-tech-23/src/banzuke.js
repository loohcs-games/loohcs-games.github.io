// 番付: スロット番号 0 = 東横綱, 1 = 西横綱, 2 = 東大関 … 大きいほど下位。各枚数は東西 2 スロット。
export const DIV = { Yokozuna: 0, Ozeki: 1, Sekiwake: 2, Komusubi: 3, Maegashira: 4, Juryo: 5, Makushita: 6, Sandanme: 7, Jonidan: 8, Jonokuchi: 9 };
const COUNTS = [1, 1, 1, 1, 17, 14, 60, 90, 100, 30];
const START = [];
let s = 0;
for (let i = 0; i < COUNTS.length; i++) { START.push(s); s += COUNTS[i] * 2; }
export const TOTAL_SLOTS = s;
export const BOUTS = 15;

export const firstSlot = d => START[d];
export const lastSlot = d => START[d] + COUNTS[d] * 2 - 1;
export function divOf(slot) {
  slot = Math.max(0, Math.min(TOTAL_SLOTS - 1, slot));
  for (let i = START.length - 1; i >= 0; i--) if (slot >= START[i]) return i;
  return 0;
}
export const numberOf = slot => Math.floor((slot - firstSlot(divOf(slot))) / 2) + 1;
export const isEast = slot => slot % 2 === 0;
export const isSekitori = slot => divOf(slot) <= DIV.Juryo;
export const isMakuuchi = slot => divOf(slot) <= DIV.Maegashira;
export const isSanyaku = slot => divOf(slot) <= DIV.Komusubi;

const DIV_NAMES = ['横綱', '大関', '関脇', '小結', '前頭', '十両', '幕下', '三段目', '序二段', '序ノ口'];
export const divName = d => DIV_NAMES[d];

export function kan(n) {
  if (n <= 0) return '〇';
  const d = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  let r = '';
  const h = Math.floor(n / 100), t = Math.floor(n / 10) % 10, o = n % 10;
  if (h > 0) r += (h === 1 ? '' : d[h]) + '百';
  if (t > 0) r += (t === 1 ? '' : d[t]) + '十';
  return r + d[o];
}

export function rankName(slot, withSide = true) {
  const d = divOf(slot);
  const side = withSide ? (isEast(slot) ? '東' : '西') : '';
  if (d <= DIV.Komusubi) return side + divName(d);
  const n = numberOf(slot);
  return side + divName(d) + (n === 1 ? '筆頭' : kan(n) + '枚目');
}
export function shortRank(slot) {
  const d = divOf(slot);
  if (d <= DIV.Komusubi) return divName(d);
  return divName(d) + kan(numberOf(slot));
}

/** そのスロット付近の力士の平均的な総合力 (0-100) */
export const strengthAt = slot => 94 - 76 * Math.pow(Math.max(0, Math.min(1, slot / (TOTAL_SLOTS - 1))), 0.5);

/** 白星 1 つの差で動くスロット数 */
export function netStep(d) {
  return [2, 2, 2, 2, 2.5, 3, 8, 13, 17, 20][d];
}
export function monthlyPay(d) {
  return [3000000, 2500000, 1800000, 1800000, 1400000, 1100000, 80000, 50000, 40000, 35000][d];
}
export function bashoName(m) {
  return { 1: '初場所', 3: '春場所', 5: '夏場所', 7: '名古屋場所', 9: '秋場所', 11: '九州場所' }[m];
}
export function dayName(d) {
  if (d === 0) return '初日';
  if (d === 7) return '中日';
  if (d === 14) return '千秋楽';
  return kan(d + 1) + '日目';
}
export function money(yen) {
  if (yen >= 1e8) return (yen / 1e8).toFixed(1) + '億円';
  return Math.floor(yen / 10000).toLocaleString() + '万円';
}

// ── 四股名 ──
const PRE = ['若', '琴', '栃', '北', '朝', '豊', '隆', '安', '玉', '霧', '大', '翔', '宝', '御', '正', '豪', '照', '阿', '錦', '遠', '志', '明', '竜', '武', '宇', '碧', '王', '千代', '佐田', '高', '東', '旭', '鶴', '魁', '白', '嶺', '浪', '紫', '龍', '常', '剣', '天', '雷', '陸', '峰'];
const SUF = ['山', '海', '風', '龍', '富士', '鵬', '錦', '国', '嵐', '昇', '勝', '桜', '城', '島', '翔', '浪', '剛', '光', '響', '若', '峰', '力', '道', '獅子', '雄', '丸', '天', '王', '川', '里', '颯', '華'];
const HEYAS = ['大鷲部屋', '朝霧部屋', '白峰部屋', '鳴瀬部屋', '東雲部屋', '荒磯浦部屋', '千鳥ヶ浜部屋', '霧ノ森部屋'];

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shikona(r = Math.random) {
  const a = PRE[Math.floor(r() * PRE.length)];
  let b = SUF[Math.floor(r() * SUF.length)];
  if (a === b) b = '山';
  return a + b;
}
export const nameForSlot = (seed, slot, bashoIndex) => shikona(rng(seed * 7919 + (slot + bashoIndex * 3) * 104729));
export const randomHeya = () => HEYAS[Math.floor(Math.random() * HEYAS.length)];
export function hashStr(str) { let h = 2166136261; for (const c of str) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
