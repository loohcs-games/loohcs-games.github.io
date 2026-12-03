import * as B from './banzuke.js';

export const STYLE = { Oshi: 0, Yotsu: 1, Gikou: 2 };
export const STYLE_NAMES = ['押し相撲', '四つ相撲', '技巧派'];
export const DIET_NAMES = ['大盛り（増量）', 'バランス', '筋肉重視'];
export const COND_NAMES = ['絶不調', '不調', '普通', '好調', '絶好調'];
export const WEEKS = 6;
export const ACTIONS = {
  teppo: ['てっぽう', '突き押し・立合が伸びる'],
  butsukari: ['ぶつかり稽古', 'スタミナ・足腰。体も大きく'],
  shiko: ['四股', '足腰が伸びる。疲労は少なめ'],
  moushiai: ['申し合い', '四つ・技・実戦勘が伸びる'],
  rest: ['休養', '疲労回復・怪我の治療'],
  tanimachi: ['タニマチ回り', '後援者を訪ねる。ご祝儀と調子'],
  shidou: ['後輩指導', '弟弟子を鍛え、部屋の評判を上げる'],
};
export const FACILITY_NAMES = ['稽古場', 'ちゃんこ場', '治療室'];
export const FACILITY_HELP = ['稽古の伸び +10%/Lv', '食事の効果 +15%/Lv', '怪我しにくく、治りが早い'];
export const FACILITY_COST = [3000000, 8000000, 20000000];

const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SAVE_KEY = 'sumo_tsuna_save_v1';

export let S = null;
const msg = (title, body) => ({ title, body });

export function overall(st) { return (st.oshi + st.yotsu + st.waza + st.ashi + st.stamina + st.tachiai) / 6; }

export function newGame(name, style, heya) {
  const st = { oshi: 18, yotsu: 18, waza: 18, ashi: 18, stamina: 18, tachiai: 18, weight: 110, muscle: 40 };
  if (style === STYLE.Oshi) { st.oshi += 6; st.tachiai += 5; st.weight = 118; st.muscle = 45; }
  else if (style === STYLE.Yotsu) { st.yotsu += 6; st.ashi += 5; st.weight = 122; st.muscle = 40; }
  else { st.waza += 7; st.ashi += 4; st.weight = 98; st.muscle = 55; }
  S = {
    shikona: name, heya, style, stats: st, diet: 1, ageMonths: 15 * 12, year: 2027, month: 1, week: 0,
    slot: B.firstSlot(B.DIV.Jonokuchi) + randi(16, 30), fatigue: 0, condition: 2,
    injury: { part: '', weeks: 0, severity: 0 }, money: 50000, kadoban: 0, history: [],
    kouhai: [], facKeiko: 0, facChanko: 0, facClinic: 0, reputation: 0,
    rival: { exists: false }, tsukebito: false, retired: false, yokozunaAchieved: false,
    seed: randi(1, 999999), yushoCount: 0, yokozunaBadStreak: 0, basho: { active: false }, log: [],
  };
  for (let i = 0; i < 3; i++) S.kouhai.push({ name: B.shikona(), power: rand(15, 30), slot: B.firstSlot(B.DIV.Jonidan) + randi(40, 200) });
  S.highestSlot = S.slot;
  log(`${heya}に入門。四股名「${name}」`);
  save();
}

export const hasSave = () => { try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; } };
export function save() { try { if (S) localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch { } }
export function load() { try { S = JSON.parse(localStorage.getItem(SAVE_KEY)); return !!S; } catch { return false; } }
export function log(s) { S.log.unshift(s); if (S.log.length > 40) S.log.pop(); }

export const ageYears = () => Math.floor(S.ageMonths / 12);
export const heyaUnlocked = () => B.isSekitori(S.slot) || S.highestSlot <= B.lastSlot(B.DIV.Juryo);
export const bashoIndex = () => (S.year - 2027) * 6 + (S.month - 1) / 2;
export const injActive = () => S.injury.weeks > 0;

export const power = (st, cond, fatigue, sev) => overall(st) + (st.weight - 130) * 0.05 + (cond - 2) * 2 - fatigue * 0.06 - sev * 6;
export const playerPower = () => power(S.stats, S.condition, S.fatigue, injActive() ? S.injury.severity : 0);
/** 相性: 四つ > 押し > 技巧 > 四つ */
export function styleEdge(a, b) {
  if (a === b) return 0;
  if ((a === STYLE.Yotsu && b === STYLE.Oshi) || (a === STYLE.Oshi && b === STYLE.Gikou) || (a === STYLE.Gikou && b === STYLE.Yotsu)) return 4;
  return -4;
}

// ── 稽古の週 ──
function ageGrowth() {
  const a = ageYears();
  return a < 20 ? 1.3 : a < 25 ? 1.1 : a < 29 ? 0.9 : a < 32 ? 0.55 : 0.3;
}
function grow(key, base, styleMatch) {
  const st = S.stats;
  const cap = Math.max(0.12, 1 - st[key] / 108);
  let g = base * ageGrowth() * (1 + 0.1 * S.facKeiko) * (0.8 + 0.1 * S.condition) * cap * rand(0.8, 1.2) * (styleMatch ? 1.15 : 1);
  if (injActive()) g *= 0.5;
  st[key] = clamp(st[key] + g, 0, 100);
}

export function doWeek(a) {
  const msgs = [];
  const st = S.stats;
  let fat = 0;
  switch (a) {
    case 'teppo': grow('oshi', 2.2, S.style === STYLE.Oshi); grow('tachiai', 1.6, S.style === STYLE.Oshi); fat = 14; break;
    case 'butsukari': grow('stamina', 2.2); grow('ashi', 0.8); grow('oshi', 0.6); st.weight += 0.5; fat = 20; break;
    case 'shiko': grow('ashi', 2.4, S.style === STYLE.Yotsu); grow('stamina', 0.6); fat = 10; break;
    case 'moushiai': grow('waza', 1.6, S.style === STYLE.Gikou); grow('yotsu', 1.8, S.style === STYLE.Yotsu); grow('tachiai', 0.6); fat = 17; break;
    case 'rest':
      fat = -30; S.condition = Math.min(4, S.condition + 1);
      if (injActive()) S.injury.weeks = Math.max(0, S.injury.weeks - 1);
      break;
    case 'tanimachi': {
      let gift = (randi(5, 21) + Math.floor(S.reputation / 4)) * 10000;
      if (B.isSekitori(S.slot)) gift *= 3;
      S.money += gift; st.weight += 1; S.condition = Math.min(4, S.condition + 1); fat = -8;
      msgs.push(msg('タニマチ回り', `後援会の社長にちゃんこ屋でご馳走になった。\nご祝儀 ${B.money(gift)} をいただいた。`));
      break;
    }
    case 'shidou':
      for (const k of S.kouhai) k.power = Math.min(95, k.power + rand(2, 5) * (1 + 0.1 * S.facKeiko));
      grow('waza', 0.6); grow('yotsu', 0.4); S.reputation += 2; fat = 8; break;
  }
  applyDiet();
  S.fatigue = clamp(S.fatigue + fat - 6 - (S.tsukebito ? 4 : 0), 0, 100);

  if (injActive()) {
    S.injury.weeks -= 1 + (Math.random() < 0.25 * S.facClinic ? 1 : 0);
    if (fat >= 14 && Math.random() < 0.25) { S.injury.weeks += 2; msgs.push(msg('怪我が悪化', `無理をして${S.injury.part}の痛みがぶり返した…`)); }
    if (S.injury.weeks <= 0) { S.injury.weeks = 0; msgs.push(msg('完治', `${S.injury.part}の怪我が治った。`)); }
  } else if (fat > 0) {
    const p = Math.max(0, S.fatigue - 50) / 250 * (1 - 0.15 * S.facClinic) + 0.01;
    if (Math.random() < p) msgs.push(injure());
  }
  if (S.fatigue > 70 && Math.random() < 0.5) S.condition = Math.max(0, S.condition - 1);
  else if (Math.random() < 0.25) S.condition = clamp(S.condition + (Math.random() < 0.5 ? 1 : -1), 0, 4);

  if (a !== 'tanimachi' && Math.random() < 0.3) { const e = randomEvent(); if (e) msgs.push(e); }
  log(`${S.month}月場所前 第${S.week + 1}週：${ACTIONS[a][0]}`);
  S.week++;
  save();
  return msgs;
}

function applyDiet() {
  const st = S.stats, k = 1 + 0.15 * S.facChanko;
  if (S.diet === 0) { st.weight += 1.6 * k; st.muscle -= 0.6; }
  else if (S.diet === 1) { st.weight += 0.6 * k; st.muscle += 0.15 * k; }
  else { st.weight += st.weight > 160 ? -0.4 : 0.2; st.muscle += 0.6 * k; }
  st.weight = clamp(st.weight, 70, 230); st.muscle = clamp(st.muscle, 5, 95);
}

function injure() {
  const parts = ['右膝', '左膝', '右足首', '左肩', '腰', '右肘', '左手の指'];
  const sev = Math.random() < 0.6 ? 1 : Math.random() < 0.75 ? 2 : 3;
  S.injury = { part: parts[randi(0, parts.length)], severity: sev, weeks: sev * 2 + randi(0, 3) };
  const grade = sev === 1 ? '軽傷' : sev === 2 ? '全治1か月' : '重傷';
  log(`${S.injury.part}を負傷（${grade}）`);
  return msg('怪我', `稽古中に${S.injury.part}を痛めた…（${grade}）\n休養で治りが早くなる。`);
}

function randomEvent() {
  const st = S.stats;
  switch (randi(0, 6)) {
    case 0: {
      const keys = [['oshi', '押し'], ['yotsu', '四つ'], ['waza', '技'], ['ashi', '足腰']][randi(0, 4)];
      st[keys[0]] = Math.min(100, st[keys[0]] + 2);
      return msg('親方の助言', `「脇が甘い。もっと腰を落とせ」\n親方の一言で何かをつかんだ。（${keys[1]} +2）`);
    }
    case 1:
      S.condition = Math.min(4, S.condition + 1);
      return msg('ファンレター', '地元の小学生から手紙が届いた。\n「テレビで見てます！」 気合いが入った。（調子アップ）');
    case 2:
      if (!S.rival.exists && S.slot < B.firstSlot(B.DIV.Jonidan)) {
        S.rival = { exists: true, name: B.shikona(), slot: Math.max(0, S.slot - randi(4, 20)), style: randi(0, 3), power: playerPower() + 3, winsVs: 0, lossesVs: 0 };
        return msg('ライバル出現', `同期入門の「${S.rival.name}」が出稽古に来た。\n「お前には負けん」――火花が散った。\n（${STYLE_NAMES[S.rival.style]}・${B.rankName(S.rival.slot)}）`);
      }
      return null;
    case 3:
      if (B.isMakuuchi(S.slot)) {
        st.waza = Math.min(100, st.waza + 2); S.fatigue = Math.min(100, S.fatigue + 10);
        return msg('横綱審議委員会 稽古総見', '横綱に胸を出してもらった。\n何番も転がされたが、得るものは大きかった。（技 +2・疲労）');
      }
      return null;
    case 4:
      if (S.fatigue > 60) { S.condition = Math.max(0, S.condition - 1); return msg('夏バテ', '食欲が落ちて体が重い…（調子ダウン）\n少し休んだほうがいいかもしれない。'); }
      return null;
    default:
      if (S.kouhai.length && B.isSekitori(S.slot)) {
        const k = S.kouhai[randi(0, S.kouhai.length)]; k.power += 2;
        return msg('付き人の成長', `付き人の${k.name}が「関取みたいになりたいっす」と稽古に励んでいる。`);
      }
      return null;
  }
}

export function buyFacility(i) {
  const key = ['facKeiko', 'facChanko', 'facClinic'][i];
  const lv = S[key];
  if (lv >= 3 || S.money < FACILITY_COST[lv]) return false;
  S.money -= FACILITY_COST[lv]; S[key]++; S.reputation += 3; save();
  return true;
}

// ── 本場所 ──
export function startBasho() {
  const r = Math.random();
  S.basho = { active: true, day: 0, wins: 0, losses: 0, absences: 0, kyujo: false, playingHurt: false, rivalFaced: false, npcBest: r < 0.15 ? 14 : r < 0.45 ? 13 : r < 0.8 ? 12 : 11, today: null, results: [] };
  save();
}
export function withdraw() {
  const b = S.basho;
  b.kyujo = true;
  const left = B.BOUTS - b.day;
  b.absences += left;
  for (let i = 0; i < left; i++) b.results.push('や 休場');
  b.day = B.BOUTS;
  save();
}

export function makeStats(s, st) {
  const x = { oshi: s, yotsu: s, waza: s, ashi: s, stamina: s, tachiai: s };
  if (st === STYLE.Oshi) { x.oshi += 9; x.tachiai += 6; x.yotsu -= 7; x.waza -= 5; }
  else if (st === STYLE.Yotsu) { x.yotsu += 9; x.ashi += 5; x.oshi -= 5; x.waza -= 3; }
  else { x.waza += 10; x.ashi += 4; x.oshi -= 6; x.tachiai -= 3; }
  for (const k of ['oshi', 'yotsu', 'waza', 'ashi', 'stamina', 'tachiai']) x[k] = clamp(x[k] + rand(-4, 4), 5, 100);
  x.weight = 105 + s * 0.65 + (st === STYLE.Oshi ? 12 : st === STYLE.Gikou ? -15 : 0) + rand(-15, 15);
  x.muscle = rand(30, 65);
  return x;
}

function poolRange(slot) {
  const d = B.divOf(slot);
  if (d <= B.DIV.Maegashira) return [0, B.lastSlot(B.DIV.Maegashira)];
  return [B.firstSlot(d), B.lastSlot(d)];
}

export function todayOpponent() {
  const b = S.basho;
  if (b.today) return b.today;
  const [lo, hi] = poolRange(S.slot);
  let o;
  const rivalOk = S.rival.exists && !b.rivalFaced && S.rival.slot >= lo && S.rival.slot <= hi && (b.day >= 10 || Math.random() < 0.1);
  if (rivalOk) {
    o = { name: S.rival.name, slot: S.rival.slot, style: S.rival.style, isRival: true, stats: makeStats(S.rival.power, S.rival.style) };
    b.rivalFaced = true;
  } else {
    const net = b.wins - b.losses - b.absences;
    const center = S.slot - Math.round(net * 1.2);
    let os = clamp(center + randi(-10, 11), lo, hi);
    if (S.slot <= B.lastSlot(B.DIV.Komusubi)) os = clamp(randi(0, 20), lo, hi);
    if (os === S.slot) os = os + 2 <= hi ? os + 2 : os - 2;
    const name = B.nameForSlot(S.seed, os, bashoIndex());
    const style = B.hashStr(name) % 3;
    o = { name, slot: os, style, isRival: false, stats: makeStats(B.strengthAt(os) + rand(-5, 5), style) };
  }
  b.today = o;
  save();
  return o;
}

export function autoResolve(o) {
  const sev = injActive() ? S.injury.severity : 0;
  const pp = power(S.stats, S.condition, S.fatigue, sev) + styleEdge(S.style, o.style);
  const op = power(o.stats, 2, 0, 0);
  const win = Math.random() < 1 / (1 + Math.exp(-(pp - op) / 7));
  return { win, kimarite: randomKimarite(win ? S.style : o.style) };
}
export function randomKimarite(s) {
  const a = s === STYLE.Oshi ? ['押し出し', '突き出し', '押し倒し', '突き落とし'] : s === STYLE.Yotsu ? ['寄り切り', '寄り倒し', '上手投げ', '下手投げ'] : ['はたき込み', '上手出し投げ', '引き落とし', '小手投げ', '肩透かし', 'とったり'];
  return a[randi(0, a.length)];
}

export function recordBout(win, kimarite) {
  const b = S.basho, o = b.today;
  if (win) b.wins++; else b.losses++;
  b.results.push(`${win ? '○' : '●'} ${kimarite}　${o.name}（${B.shortRank(o.slot)}）`);
  if (o.isRival) { if (win) S.rival.winsVs++; else S.rival.lossesVs++; }
  S.fatigue = clamp(S.fatigue + 3, 0, 100);
  if (!win && Math.random() < 0.02 && !injActive()) log('取組で' + injure().body);
  b.day++;
  b.today = null;
  save();
}

export function finishBasho() {
  const msgs = [];
  const b = S.basho, oldSlot = S.slot, oldDiv = B.divOf(oldSlot);
  let yusho = false;
  if (!b.kyujo && b.wins > b.npcBest) yusho = true;
  else if (!b.kyujo && b.wins === b.npcBest) {
    yusho = Math.random() < 0.5;
    msgs.push(msg('優勝決定戦', yusho ? '相星決戦を制した！' : '優勝決定戦で敗れた…あと一歩。'));
  }
  const rec = { year: S.year, month: S.month, slot: oldSlot, wins: b.wins, losses: b.losses, absences: b.absences, yusho };
  S.history.push(rec);

  let pay = B.monthlyPay(oldDiv) * 2;
  if (B.isMakuuchi(oldSlot)) pay += b.wins * 60000;
  if (yusho) {
    S.yushoCount++;
    const prize = oldDiv <= B.DIV.Maegashira ? 10000000 : oldDiv === B.DIV.Juryo ? 2000000 : oldDiv === B.DIV.Makushita ? 500000 : 200000;
    pay += prize;
    const dn = oldDiv <= B.DIV.Maegashira ? '幕内' : B.divName(oldDiv);
    msgs.push(msg(`${dn}優勝！`, `${b.wins}勝${b.losses + b.absences}敗で優勝！\n賞金 ${B.money(prize)}。` + (oldDiv <= B.DIV.Maegashira ? '\n天皇賜杯を抱いた。' : '')));
    S.reputation += oldDiv <= B.DIV.Maegashira ? 20 : 5;
  }
  S.money += pay;

  S.slot = nextSlot(rec, msgs);
  S.highestSlot = Math.min(S.highestSlot, S.slot);
  const newDiv = B.divOf(S.slot);
  const verdict = b.kyujo && b.wins + b.losses === 0 ? '全休' : b.wins >= 8 ? '勝ち越し' : '負け越し';
  log(`${S.year}年${B.bashoName(S.month)} ${B.shortRank(oldSlot)} ${b.wins}勝${b.losses}敗${b.absences > 0 ? b.absences + '休' : ''}（${verdict}）`);

  if (newDiv <= B.DIV.Juryo && oldDiv > B.DIV.Juryo) {
    S.tsukebito = true;
    msgs.push(msg('新十両昇進！関取になった', 'ついに関取の仲間入り。\n・大銀杏が結えるようになった\n・月給が出る（月110万円〜）\n・付き人がつき、疲れが抜けやすくなった\n・部屋の運営に関われるようになった（部屋メニュー解放）\n・絹の締め込み（色まわし）を締められる'));
  }
  if (newDiv <= B.DIV.Maegashira && oldDiv > B.DIV.Maegashira) msgs.push(msg('新入幕！', '幕内力士として土俵入りに臨む。\n懸賞金も懸かるようになった。'));
  if (newDiv === B.DIV.Ozeki && oldDiv > B.DIV.Ozeki) msgs.push(msg('大関昇進 伝達式', `「謹んでお受けいたします。\n大関の名に恥じぬよう、一層精進いたします」\n――${S.shikona}、大関昇進。`));
  if (newDiv === B.DIV.Yokozuna && oldDiv !== B.DIV.Yokozuna) {
    S.yokozunaAchieved = true;
    msgs.push(msg('横綱 誕生！', `「横綱の名を汚さぬよう、不撓不屈の精神で精進いたします」\n${S.shikona}、ついに綱を張る。\n\n――目標達成！ このまま現役を続けることもできます。`));
  }
  if (B.isSekitori(oldSlot) && !B.isSekitori(S.slot)) {
    S.tsukebito = false;
    msgs.push(msg('幕下陥落', '関取の座を失った…。大銀杏も給料も付き人もなくなる。\nもう一度這い上がるしかない。'));
  }

  S.ageMonths += 2;
  if (ageYears() >= 30) {
    const d = (ageYears() - 29) * 0.35, st = S.stats;
    st.oshi -= rand(0, d); st.yotsu -= rand(0, d); st.waza -= rand(0, d * 0.5); st.ashi -= rand(0, d); st.stamina -= rand(0, d * 1.2); st.tachiai -= rand(0, d);
  }
  for (const k of S.kouhai) {
    const was = B.isSekitori(k.slot);
    const diff = k.power + rand(-8, 8) - B.strengthAt(k.slot);
    k.slot = clamp(k.slot - Math.round(diff * B.netStep(B.divOf(k.slot)) * 0.4), B.firstSlot(B.DIV.Komusubi), B.TOTAL_SLOTS - 1);
    if (!was && B.isSekitori(k.slot)) {
      S.reputation += 15; S.money += 1000000;
      msgs.push(msg('弟弟子が関取に！', `後輩の${k.name}が十両に昇進した！\n部屋の評判が上がり、後援会から祝い金（100万円）が届いた。`));
    }
  }
  if (S.rival.exists) {
    S.rival.power += rand(0, 2.2) * ageGrowth();
    const diff = S.rival.power - B.strengthAt(S.rival.slot) + rand(-5, 5);
    S.rival.slot = clamp(S.rival.slot - Math.round(diff * B.netStep(B.divOf(S.rival.slot)) * 0.4), 0, B.TOTAL_SLOTS - 1);
  }
  if (oldDiv === B.DIV.Yokozuna) {
    S.yokozunaBadStreak = b.wins >= 10 ? 0 : S.yokozunaBadStreak + 1;
    if (S.yokozunaBadStreak === 2) msgs.push(msg('横審の激励', '横綱審議委員会から「激励」が出た。\n次の場所で結果を残さなければ…'));
  }
  if (ageYears() >= 40) msgs.push(retire('体力の限界。40歳を迎え、土俵を去る決意をした。'));
  else if (oldDiv === B.DIV.Yokozuna && S.yokozunaBadStreak >= 3) msgs.push(retire('横綱として結果を残せず、引退を決意した。'));

  S.month += 2;
  if (S.month > 12) { S.month -= 12; S.year++; }
  S.week = 0;
  S.basho = { active: false };
  if (injActive()) S.injury.weeks = Math.max(1, S.injury.weeks - 1);
  save();
  return msgs;
}

export function retire(reason) { S.retired = true; save(); return msg('引退', reason); }

function recentSanyaku() {
  let sum = 0, n = 0;
  for (let i = S.history.length - 1; i >= 0 && n < 3; i--) {
    const r = S.history[i];
    if (!B.isSanyaku(r.slot)) break;
    sum += r.wins; n++;
  }
  return [sum, n];
}

function nextSlot(rec, msgs) {
  const slot = rec.slot, d = B.divOf(slot), wins = rec.wins;
  const kachi = wins >= 8, net = wins - (rec.losses + rec.absences);
  switch (d) {
    case B.DIV.Yokozuna: return slot;
    case B.DIV.Ozeki: {
      if (kachi) {
        S.kadoban = 0;
        const n = S.history.length;
        if (n >= 2) {
          const prev = S.history[n - 2];
          const prevOzeki = B.divOf(prev.slot) === B.DIV.Ozeki;
          if (prevOzeki && ((rec.yusho && prev.yusho) || (rec.wins >= 13 && prev.wins >= 13 && (rec.yusho || prev.yusho))))
            return B.firstSlot(B.DIV.Yokozuna) + (rec.yusho ? 0 : 1);
        }
        if (rec.yusho || wins >= 12) msgs.push(msg('綱取りへ', '来場所は綱取りの場所になる。\n13勝以上での優勝なら横綱昇進が見えてくる。'));
        return B.firstSlot(B.DIV.Ozeki) + (wins >= 11 ? 0 : 1);
      }
      if (S.kadoban === 1) {
        S.kadoban = 0;
        msgs.push(msg('大関陥落', 'カド番で負け越し、関脇に陥落した。'));
        return B.firstSlot(B.DIV.Sekiwake) + 1;
      }
      S.kadoban = 1;
      msgs.push(msg('カド番', '大関で負け越し。来場所はカド番となる。\n負け越せば関脇陥落だ。'));
      return slot;
    }
    case B.DIV.Sekiwake:
    case B.DIV.Komusubi: {
      const [sum, n] = recentSanyaku();
      if (d === B.DIV.Sekiwake && n >= 3 && sum >= 33 && wins >= 10) return B.firstSlot(B.DIV.Ozeki) + 1;
      if (kachi) {
        if (d === B.DIV.Sekiwake && sum >= 22 && wins >= 10 && n >= 2) msgs.push(msg('大関取りへ', `三役直近の白星は${sum}勝。\n「三場所33勝」が大関昇進の目安だ。`));
        if (d === B.DIV.Komusubi && wins >= 10) return B.firstSlot(B.DIV.Sekiwake) + 1;
        return B.firstSlot(d) + (net >= 3 ? 0 : 1);
      }
      if (d === B.DIV.Sekiwake && wins === 7) return B.firstSlot(B.DIV.Komusubi);
      return B.firstSlot(B.DIV.Maegashira) + Math.max(0, -net - 1) * 2 + randi(0, 2);
    }
    default: {
      const step = B.netStep(d);
      let ns = slot - Math.round(net * step + rand(-1, 1));
      if (rec.yusho && d > B.DIV.Juryo) ns -= Math.round(step * 3);
      const komu = B.firstSlot(B.DIV.Komusubi);
      if (ns < B.firstSlot(B.DIV.Maegashira)) {
        const upper = B.numberOf(slot) <= 4 && d === B.DIV.Maegashira;
        ns = (upper && kachi) || (wins >= 11 && d === B.DIV.Maegashira) ? komu + 1 : B.firstSlot(B.DIV.Maegashira);
      }
      return clamp(ns, komu, B.TOTAL_SLOTS - 1);
    }
  }
}
