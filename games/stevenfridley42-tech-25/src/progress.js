// やりこみ要素：目標（クエスト）・能力・図鑑・宝物・巣の飾り
import { THREE, V3, SURFACE, DAY_LEN, $, P, S, toast, scene, rand } from './core.js';
import { dens, DEN_R, groundH, TREASURE_TYPES, treasureMesh } from './world.js';
export { TREASURE_TYPES };
import { Sfx } from './audio.js';

// ================= 記録（カウンター） =================
export function resetProgress() {
  P.c = { eat: {}, ambush: 0, pry: 0, potT: 0, escape: 0, treasure: 0, wrecks: [], wins: {}, boss: 0, maxDepth: 0, nightOut: 0 };
  P.sp = 0;
  P.skills = Object.fromEntries(Object.keys(SKILLS).map((k) => [k, 0]));
  P.dex = {};
  P.treasures = [];
  P.questI = 0;
  refreshGarden();
}
export const sk = (k) => (P.skills ? P.skills[k] : 0);

// ================= 能力 =================
export const SKILLS = {
  ink: { name: '墨袋', icon: '🖤', desc: '墨の雲が大きく長持ちし、ためる時間も短くなる' },
  jet: { name: 'ろうと', icon: '💨', desc: 'ジェット噴射が強くなり、スタミナの消費が減る' },
  camo: { name: '色素胞', icon: '🎨', desc: '擬態が速くなり、動いていても見つかりにくい' },
  reach: { name: '長い腕', icon: '🦑', desc: '腕がのびて、遠くの獲物まで届く' },
  venom: { name: '毒の唾液', icon: '☠️', desc: '貝を早く開けられ、格闘で力が出る' },
  body: { name: '丈夫な体', icon: '💪', desc: '最大体力が増え、受けるダメージが減る' },
  regen: { name: '再生', icon: '✨', desc: '体力の回復と、失った腕の再生が早くなる' },
  senses: { name: '感覚', icon: '👁', desc: 'Lv1 近くの獲物 / Lv2 天敵 / Lv3 宝物が方角バーにうつる' },
};
export const SKILL_MAX = 3;
export function learn(k) {
  if (P.sp <= 0 || P.skills[k] >= SKILL_MAX) return false;
  P.sp--; P.skills[k]++;
  if (k === 'body') { P.maxHp += 15; P.hp += 15; }
  Sfx.grow();
  return true;
}
export function gainSP(n, why) {
  P.sp += n;
  toast(`能力ポイント +${n}（${why}）　Kキーで能力を強くできる`, 'grow');
}

// ================= 図鑑 =================
export const DEX = {
  crab: { name: 'カニ', fact: '横歩きが得意。固いハサミで身を守るが、タコの大好物。' },
  hermit: { name: 'ヤドカリ', fact: '巻貝の殻を借りて暮らす。危ないと殻にこもる。' },
  shrimp: { name: 'エビ', fact: '危険を感じると、尾をはじいて後ろへ素早く跳ねる。' },
  clam: { name: '二枚貝', fact: '殻をかたく閉じる。タコは腕の力でこじ開けたり、殻に小さな穴をあけたりする。まれに真珠が入っている。' },
  snail: { name: '巻貝', fact: 'ゆっくり岩をはう。タコは殻に穴をあけて中身を食べることがある。' },
  flounder: { name: 'ヒラメ', fact: '砂の色に体を合わせて隠れる。両目が体の片側にある。' },
  fish: { name: '小魚', fact: '群れで泳ぐことで、天敵に狙われにくくしている。' },
  lobster: { name: 'イセエビ', fact: '長い触角と固い殻をもつ。夜に岩かげから出てくる。' },
  bream: { name: 'クロダイ', fact: '岩場やサンゴ礁を泳ぐ大きな魚。用心深い。' },
  shark: { name: 'サメ', fact: 'するどい嗅覚と、生き物の電気を感じる感覚で獲物を探す。' },
  grouper: { name: '大ハタ', fact: '大きな口で一気に吸いこむ、待ち伏せの名人。' },
  eel: { name: 'ウツボ', fact: '岩のすき間に住む。口をぱくぱくさせて呼吸している。' },
  moon: { name: 'ミズクラゲ', fact: '体のほとんどが水。毒は弱い。' },
  nettle: { name: 'アカクラゲ', fact: '長い触手に強い毒をもつ。近づかないように。' },
  turtle: { name: 'ウミガメ', fact: '何十年も生きる。クラゲを食べることもある。' },
  ray: { name: 'エイ', fact: '平たい体で、海底すれすれを飛ぶように泳ぐ。' },
  sardine: { name: 'イワシの群れ', fact: '何百匹もが渦を巻いて泳ぎ、大きな一匹のように見せる。' },
  whale: { name: 'クジラ', fact: '歌のような声で、遠くの仲間と話す。' },
  boss: { name: '大ザメ「キバ」', fact: 'この海の伝説。夜の海にあらわれ、どんな生き物も恐れる。' },
};
export function discover(id) {
  if (!DEX[id] || P.dex[id]) return;
  P.dex[id] = 1;
  P.xp += 1;
  toast(`📖 図鑑に登録：${DEX[id].name}`, 'good');
  Sfx.ding();
  const n = Object.keys(P.dex).length;
  if (n % 5 === 0) gainSP(1, `図鑑 ${n}種類`);
}

// ================= 宝物 =================
export function addTreasure(type, how) {
  P.treasures.push(type);
  P.c.treasure++;
  toast(`💎 ${TREASURE_TYPES[type].name}を手に入れた！${how ? '（' + how + '）' : ''}　巣に飾られる`, 'good');
  Sfx.grow();
  refreshGarden();
}
// 巣のまわりに宝物を並べる（タコは巣のまわりに物を集める習性がある）
const garden = new THREE.Group();
scene.add(garden);
function refreshGarden() {
  while (garden.children.length) garden.remove(garden.children[0]);
  const d = dens[0];
  if (!d || !P.treasures) return;
  P.treasures.slice(0, 40).forEach((type, i) => {
    const m = treasureMesh(type);
    const a = (i * 2.399) % (Math.PI * 2), r = DEN_R + 0.8 + (i % 4) * 0.35;
    const x = d.c.x + Math.cos(a) * r, z = d.c.z + Math.sin(a) * r;
    m.position.set(x, groundH(x, z) + 0.08, z);
    m.rotation.set(rand(0, 1), rand(0, 6), 0);
    garden.add(m);
  });
}

// ================= 目標（クエスト） =================
const eaten = (t) => P.c.eat[t] || 0;
const QUESTS = [
  { text: 'カニを3匹食べよう', prog: () => [eaten('crab'), 3], sp: 1 },
  { text: '擬態したまま獲物に近づいて「奇襲」しよう', sub: 'Eで擬態 → 気づかれずに捕まえると奇襲成功', prog: () => [P.c.ambush, 1], sp: 1 },
  { text: '貝をこじ開けて2つ食べよう', sub: '二枚貝・ヤドカリ・巻貝はクリック長押し', prog: () => [P.c.pry, 2], sp: 1 },
  { text: '生き物図鑑に8種類登録しよう', sub: 'Tabキーで図鑑。近くで見るだけで登録される', prog: () => [Object.keys(P.dex).length, 8], sp: 1 },
  { text: 'タコツボの中に5秒隠れよう', sub: '砂地にころがっている壺。小さいうちだけ入れる', prog: () => [Math.min(5, Math.floor(P.c.potT)), 5], sp: 1, skipIf: () => P.stage >= 3 },
  { text: '「若ダコ」に成長しよう', prog: () => [Math.min(P.stage, 2), 2], sp: 0 },
  { text: '宝物を3つ集めよう', sub: 'キラキラ光る物を足で拾う。二枚貝から真珠が出ることも', prog: () => [P.c.treasure, 3], sp: 1 },
  { text: 'サメに見つかって、逃げ切ろう', sub: '墨・擬態・巣・タコツボでまこう', prog: () => [P.c.escape, 1], sp: 1 },
  { text: '沈没船を見つけよう', sub: '方角バーの ⚓ をたどろう。宝箱があるらしい', prog: () => [P.c.wrecks.length, 1], sp: 1, compassWreck: true },
  { text: '「一人前のタコ」に成長しよう', prog: () => [Math.min(P.stage, 3), 3], sp: 0 },
  { text: 'ウツボと格闘して勝とう', sub: '一人前になると、飛びかかってきたウツボを捕まえられる。クリック連打！', prog: () => [P.c.wins.eel || 0, 1], sp: 2 },
  { text: '深さ80mの深場までもぐろう', sub: '東の海は深く暗い。クジラが歌っているらしい', prog: () => [Math.min(80, Math.floor(P.c.maxDepth)), 80], sp: 1 },
  { text: '3日目の朝を迎えよう', prog: () => [Math.min(3, Math.floor(P.time / DAY_LEN) + 1), 3], sp: 1 },
  { text: '「大ダコ」に成長しよう', prog: () => [Math.min(P.stage, 4), 4], sp: 0 },
  { text: '大ハタと格闘して勝とう', prog: () => [P.c.wins.grouper || 0, 1], sp: 2 },
  { text: '宝物を10こ集めよう', prog: () => [P.c.treasure, 10], sp: 1 },
  { text: '「海の主」に成長しよう', prog: () => [Math.min(P.stage, 5), 5], sp: 1 },
  { text: 'サメと格闘して勝とう', sub: '海の主なら、サメさえ捕まえられる', prog: () => [P.c.wins.shark || 0, 1], sp: 2 },
  { text: '伝説の大ザメ「キバ」を倒そう', sub: '夜の海にあらわれる。3回格闘で勝てば倒せる', prog: () => [P.c.boss, 1], sp: 3 },
];
export function currentQuest() { return QUESTS[P.questI] || null; }
let questFlash = 0;
export function updateQuests(dt) {
  if (S.tutorial && !S.tutorial.done) return;
  P.c.maxDepth = Math.max(P.c.maxDepth, SURFACE - P.pos.y);
  if (P.inPot) P.c.potT += dt;
  let q = currentQuest();
  while (q && q.skipIf?.()) { P.questI++; q = currentQuest(); }
  if (!q) return;
  const [a, b] = q.prog();
  if (a >= b) {
    P.questI++;
    Sfx.ding();
    toast(`🏁 目標達成：${q.text}`, 'grow');
    P.xp += 3;
    if (q.sp) setTimeout(() => gainSP(q.sp, '目標達成'), 800);
    questFlash = 1.5;
    if (!currentQuest()) setTimeout(() => toast('すべての目標を達成した！ きみはこの海の伝説だ', 'grow'), 2500);
  }
  questFlash = Math.max(0, questFlash - dt);
}
export function questHTML() {
  const q = currentQuest();
  if (!q) return '<b>🏁 すべての目標を達成！</b>';
  const [a, b] = q.prog();
  return `<div class="qh">目標 ${P.questI + 1}/${QUESTS.length}</div><b>${q.text}</b> <span class="qp">${Math.min(a, b)}/${b}</span>${q.sub ? `<div class="qs">${q.sub}</div>` : ''}`;
}
export const questWantsWreck = () => !!currentQuest()?.compassWreck;

// ================= 能力・図鑑の画面 =================
export function renderSkills() {
  $('spText').textContent = `能力ポイント：${P.sp}`;
  $('skillList').innerHTML = Object.entries(SKILLS).map(([k, s]) => {
    const lv = P.skills[k];
    const dots = '●'.repeat(lv) + '○'.repeat(SKILL_MAX - lv);
    const can = P.sp > 0 && lv < SKILL_MAX;
    return `<div class="skill"><div class="si">${s.icon}</div><div class="sd"><b>${s.name}</b> <span class="dots">${dots}</span><br><small>${s.desc}</small></div>
      <button class="btn mini" data-skill="${k}" ${can ? '' : 'disabled'}>${lv >= SKILL_MAX ? '最大' : '強化'}</button></div>`;
  }).join('');
  $('skillList').querySelectorAll('button[data-skill]').forEach((b) => { b.onclick = () => { if (learn(b.dataset.skill)) renderSkills(); }; });
}
export function renderDex() {
  const ids = Object.keys(DEX);
  const n = Object.keys(P.dex).length;
  $('dexCount').textContent = `${n} / ${ids.length} 種類`;
  $('dexList').innerHTML = ids.map((id) => {
    const d = DEX[id], got = P.dex[id];
    const e = P.c.eat[id] || 0;
    return `<div class="dex ${got ? '' : 'unk'}"><b>${got ? d.name : '？？？'}</b>${got && e ? `<span class="ate">食べた数 ${e}</span>` : ''}<br><small>${got ? d.fact : 'まだ出会っていない'}</small></div>`;
  }).join('');
  $('treasureText').textContent = P.treasures.length ? `集めた宝物：${P.treasures.length}こ（${[...new Set(P.treasures)].map((t) => TREASURE_TYPES[t].name).join('・')}）` : '集めた宝物：まだない';
}
