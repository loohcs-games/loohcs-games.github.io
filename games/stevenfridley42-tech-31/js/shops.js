// ===== 町のお店（パン屋・鍛冶屋・酒場・薬屋・製本屋・厩舎・浴場・礼拝堂） =====
const TAVERN_NAMES = ['樽と竪琴', '赤い雄鶏', '眠る巡礼者', '金の杯', '三匹の鱒', '陽気な修道士', '古い錨', '踊る熊'];
const SHOP_DEFS = {
  bakery: { name: 'パン屋', desc: '朝から香ばしい匂い。焼きたての黒パンと蜂蜜菓子。', cmds: ['buy_bread'] },
  smith: { name: '鍛冶屋', desc: '炉の火が赤々と燃える。蹄鉄も剣も打つ。', cmds: ['arms'] },
  tavern: { name: '酒場', desc: '旅人・学生・商人が集まる。噂話はここで拾える。', cmds: ['rumor', 'drink'] },
  apothecary: { name: '薬屋', desc: '薬草の束が天井から下がる。体の不調はここで。', cmds: ['medicine'] },
  bookbinder: { name: '製本屋', desc: '羊皮紙と革の匂い。古本も扱っている。', cmds: ['oldbook', 'bindwork'] },
  stable: { name: '厩舎', desc: '馬を売り、旅人の馬を預かる。', cmds: ['horse'] },
  bath: { name: '浴場', desc: '湯気の立つ公衆浴場。旅の疲れがとれる。', cmds: ['bath'] },
  chapel: { name: '礼拝堂', desc: '町の人が祈りに来る小さな礼拝堂。', cmds: ['pray'] },
};
function shopsFor(id) {
  const c = CITIES[id], R = rngOf('shops' + id), big = c.buildings.length >= 3;
  const list = ['tavern', 'bakery', 'smith', 'apothecary', 'stable', 'chapel'];
  if (c.academy) list.push('bookbinder');
  if (big) list.push('bath');
  return list.map(k => { const d = SHOP_DEFS[k]; return { id: k, type: k, name: k === 'tavern' ? `酒場「${TAVERN_NAMES[Math.floor(R() * TAVERN_NAMES.length)]}」` : d.name, desc: d.desc, cmds: d.cmds.slice() }; });
}
const weekOnce = k => { if (G.flags[k] === G.slot) return false; G.flags[k] = G.slot; return true; };
Object.assign(CMD, {
  buy_bread: { label: 'パンを買う（3）', run: () => { const p = G.p; if (p.money < 3) return toast('お金が足りない。'); if (!weekOnce('bread')) return toast('今週はもう十分食べた。'); p.money -= 3; p.health = Math.min(100, p.health + 5); toast('焼きたてのパンを食べた（健康+5）'); render(); } },
  arms: { label: '短剣と革の胴着を買う（25）', run: () => { const p = G.p; if ((p.armor || 0) >= 12) return toast('これ以上の装備はいらない。'); if (p.money < 25) return toast('お金が足りない。'); p.money -= 25; p.armor = (p.armor || 0) + 4; toast(`身を守る装備を整えた（防衛力+4、合計+${p.armor}）`); render(); } },
  rumor: { label: '噂話を聞く（2）', run: () => { const p = G.p; if (p.money < 2) return toast('お金が足りない。'); if (!weekOnce('rumor')) return toast('今週の噂はもう聞いた。'); p.money -= 2; showModal({ title: '酒場の噂', scene: 'tavern', text: rumorText() }); } },
  drink: { label: '酒をおごって語り合う（8）', days: 10, run: () => { const p = G.p; if (p.money < 8) return toast('お金が足りない。'); act(10, () => { p.money -= 8; p.fame += 1; stat('rhet', 0.6); const ss = NPCS.filter(d => cityHere(d.id)); if (ss.length) { const d = pick(ss); N(d.id).aff += 4; toast(`${d.name}も来ていて、夜更けまで語り合った（友好度+4・弁論↑）`); } else toast('町の人と打ち解けた（弁論↑・名声+1）'); }); } },
  medicine: { label: '薬を買う（15）', run: () => { const p = G.p; if (p.health >= 100) return toast('どこも悪くない。'); if (p.money < 15) return toast('お金が足りない。'); p.money -= 15; p.health = Math.min(100, p.health + 18); toast('苦い薬湯を飲んだ（健康+18）'); render(); } },
  oldbook: { label: '古本の山を探す', run: () => { const p = G.p; const its = ITEMS.filter(it => !p.items.includes(it.id) && !it.relic); if (!its.length) return toast('めぼしい本はもう持っている。'); const it = its[Math.floor(rngOf('ob' + p.city + Math.floor(G.slot / 4))() * its.length)], pr = Math.round(it.price * 0.6); showModal({ title: '製本屋の古本', scene: 'library', text: `埃をかぶった山の中から、思わぬ一冊が見つかった。\n\n${it.name}（定価${it.price} → ${pr}フローリン）\n${it.desc}\n→ ${it.fields.map(f => FIELDS[f].name).join('・')}の講読+${it.bonus}`, choices: [{ label: `買う（${pr}）`, disabled: p.money < pr, fn: () => { p.money -= pr; p.items.push(it.id); toast(`${it.name}を安く手に入れた。`); } }, { label: 'やめる', cls: 'gray' }] }); } },
  bindwork: { label: '製本の仕事を手伝う', days: 10, run: () => act(10, () => { G.p.money += 5; stat('auth', 0.3); toast('製本を手伝った（+5フローリン・博識↑）'); }) },
  horse: { label: '馬を買う（60）', run: () => { const p = G.p; if (p.horse) return toast('もう馬を持っている。'); if (p.money < 60) return toast('お金が足りない。'); p.money -= 60; p.horse = true; toast('馬を手に入れた（陸の旅が1.4倍速くなる）'); render(); } },
  bath: { label: '湯につかる（4）', run: () => { const p = G.p; if (p.money < 4) return toast('お金が足りない。'); if (!weekOnce('bath')) return toast('今週はもう湯につかった。'); p.money -= 4; p.health = Math.min(100, p.health + 8); toast('湯で疲れがとれた（健康+8）'); render(); } },
  pray: { label: '祈る', days: 10, run: () => act(10, () => { const p = G.p; stat('faith', 0.8); p.church += 1; p.susp = Math.max(0, p.susp - 1); toast('静かに祈った（信心↑・教会+1・嫌疑-1）'); }) },
});
function rumorText() {
  const p = G.p, L = [];
  const far = NPCS.filter(d => active(d.id) && N(d.id).city !== p.city && scholar(d.id));
  for (let i = 0; i < 2 && far.length; i++) { const d = far.splice(Math.floor(Math.random() * far.length), 1)[0]; L.push(`「${d.name}なら、いま${CITIES[N(d.id).city].name}にいるって話だ。${STANCE[d.stance].name}の人らしいね」`); }
  const rv = NPCS.filter(d => active(d.id) && d.fields.includes(p.field)).sort((a, b) => N(b.id).disc[p.field] - N(a.id).disc[p.field])[0];
  if (rv) L.push(`「${FIELDS[p.field].name}の研究なら、${rv.name}がずいぶん先を行ってるらしい」`);
  if (p.susp >= 40) L.push('「……あんた、審問官に目をつけられてるって噂だぜ。気をつけな」');
  if (p.church <= -20) L.push('「教会の連中があんたのことを悪く言ってたよ」');
  if (!p.horse) L.push('「遠くへ旅するなら、厩舎で馬を買うといい。ずっと早く着く」');
  L.push(pick(['「南の港に疫病の船が来たとか来ないとか……」', '「アヴィニョンの教皇様は、たいそう金がお好きだそうだ」', '「大学の先生同士の喧嘩は、剣の決闘よりおっかないね」', '「新しい本はボローニャかパリで探すのが一番さ」']));
  return L.join('\n\n');
}
