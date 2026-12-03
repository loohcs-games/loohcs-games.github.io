import { G, save, rng } from './core.js';
import { COATS, OUTFITS, GLASSES } from './actors.js';
import { $, sheet, toast, award, info, fade, refreshStat } from './ui.js';
import { sfx } from './audio.js';
import { W, LOC } from './world.js';
import { Rooms, FREE } from './rooms.js';
import { Inv, WEAPONS } from './weapons.js';
import { rangeChallenge } from './range.js';
import { arcadeGame } from './arcadegame.js';

// Things to do in Harlow between cases: money, shops, wanted posters, records and things to collect.
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const money = n => '$' + n.toLocaleString('en-US');

W.pay = (n, why) => {
  if (!n) return;
  G.cash = (G.cash || 0) + n; refreshStat(); sfx.tick();
  toast(`+${money(n)}  ${why}`, 'good', 3200);
};
function spend(n) {
  if ((G.cash || 0) < n) { sfx.bad(); toast(`お金が足りない (${money(n)} 必要 / 所持 ${money(G.cash || 0)})`, '', 3000); return false; }
  G.cash -= n; refreshStat(); sfx.good(); save(); return true;
}
const owned = () => (G.owned = G.owned || {});
const records = () => (G.records = G.records || {});

// ---------- Wanted posters on the office board ----------
const COATW = ['茶色のコート', '紺のコート', 'えんじ色のコート', '深緑のコート', '灰色のコート'];
const COATC = ['#6b4a2f', '#2f3a52', '#7a2f2a', '#4a5a3c', '#8a8a84'];
const GLW = ['サングラス', '丸メガネ', '眼鏡なし'];
const BDW = ['口ひげ', 'あごひげ', 'ひげなし'];
const WANTED = [
  { id: 'donnelly', name: 'ジョー・ドネリー', alias: '"ナイフ"', crime: '連続強盗・傷害', reward: 400, c: 0, g: 2, b: 0, near: 'bank' },
  { id: 'vasquez', name: 'ラモン・バスケス', alias: '"ディーラー"', crime: '偽造通貨の流通', reward: 500, c: 1, g: 0, b: 2, near: 'arcade' },
  { id: 'kessler', name: 'カール・ケスラー', alias: '"教授"', crime: '債券詐欺 (州をまたいで逃亡)', reward: 650, c: 4, g: 1, b: 1, near: 'meridian' },
  { id: 'malone', name: 'ダニー・マローン', alias: '"ハンドル"', crime: '盗難車の州外移送', reward: 450, c: 3, g: 0, b: 0, near: 'motel' },
  { id: 'ricci', name: 'ポーリー・リッチ', alias: '"ポケット"', crime: '郵便物の窃盗・小切手偽造', reward: 350, c: 2, g: 2, b: 2, near: 'diner' },
  { id: 'hale', name: 'ウェス・ヘイル', alias: '"ドク"', crime: '銀行強盗 (3件)', reward: 800, c: 1, g: 1, b: 0, near: 'hall' },
  { id: 'brandt', name: 'ヴィクター・ブラント', alias: '"大佐"', crime: '武器の密輸', reward: 900, c: 4, g: 0, b: 1, near: 'docks' },
  { id: 'cole', name: 'ジミー・コール', alias: '"ラッキー"', crime: '違法賭博の元締め', reward: 550, c: 0, g: 1, b: 2, near: 'home' },
];
const areaOf = w => { const l = LOC[w.near]; return { x: l.x, z: l.z + 30, area: `${l.name}の周辺` }; };
function wantedBoard() {
  const done = G.wantedDone || [];
  const open = WANTED.filter(w => !done.includes(w.id)).slice(0, 3);
  if (W.busyIncident()) { toast('いまは別の事件に対応中だ。片づけてから手配書を見よう。'); return; }
  const s = sheet(`<div class="wantedB"><small>HARLOW FBI / 指名手配</small><h2>手配書の掲示板</h2>
    <p class="sub">犯人の特徴を覚えて、書かれた地区で探し出せ。似た格好の男が何人かいる。<b>3つの特徴が全部合う男</b>に <kbd>E</kbd> で身分証を確認し、逃げたら追って確保。連行すると懸賞金が出る。</p>
    <div class="posters">${open.map(w => { const a = areaOf(w); return `<div class="poster"><b class="pw">WANTED</b><div class="ph" style="--c:${COATC[w.c]}"><i class="${w.g === 0 ? 'sh' : w.g === 1 ? 'rd' : ''}"></i><u class="${w.b === 0 ? 'mu' : w.b === 1 ? 'bd' : ''}"></u></div>
      <h3>${esc(w.alias)} ${esc(w.name)}</h3><p>${esc(w.crime)}</p><ul><li>${COATW[w.c]}</li><li>${GLW[w.g]}</li><li>${BDW[w.b]}</li></ul><p class="where">最後の目撃: ${esc(a.area)}</p>
      <em>懸賞金 ${money(w.reward)}</em><button class="btn pri" data-id="${w.id}">追う</button></div>`; }).join('') || '<p>手配犯は全員つかまえた。見事だ。</p>'}</div>
    <p class="sub">逮捕済み ${done.length} / ${WANTED.length}</p><button class="btn" id="wclose" style="width:100%">閉じる</button></div>`, 'card wideC');
  s.querySelector('#wclose').onclick = () => s.close();
  s.querySelectorAll('[data-id]').forEach(b => b.onclick = () => {
    const w = WANTED.find(q => q.id === b.dataset.id); s.close();
    G.huntQueued = { ...w, ...areaOf(w) };
    toast(`${w.alias} ${w.name} の手配書を持った。外に出ると捜索開始。特徴: ${COATW[w.c]}・${GLW[w.g]}・${BDW[w.b]}`, 'good', 7000);
  });
}
W.onWantedDone = w => { G.wantedDone = G.wantedDone || []; if (!G.wantedDone.includes(w.id)) G.wantedDone.push(w.id); save(); };
// The hunt starts once you are back on the street
setInterval(() => {
  if (!G.huntQueued || W.zone() || G.busy || G.ui || W.busyIncident()) return;
  const w = G.huntQueued; G.huntQueued = null;
  W.startIncident('fugitive', { wanted: w });
}, 600);

// ---------- Gun shop ----------
function gunShop() {
  const o = owned(), have = id => G.inv.weapons.includes(id);
  const rows = [
    { id: 'ammo', name: '弾薬の補充', desc: '全ての銃の弾を満タンにする。', price: 20 },
    { id: 'shotgun', name: WEAPONS.shotgun.name, desc: WEAPONS.shotgun.desc, price: 600, gun: true },
    { id: 'smg', name: WEAPONS.smg.name, desc: WEAPONS.smg.desc, price: 1200, gun: true },
    { id: 'vest', name: '防弾ベスト', desc: '撃たれても体力が減りにくくなる (アーマー100)。', price: 250, vest: true },
  ];
  const s = sheet(`<div class="shop"><small>サルの銃砲店</small><h2>何にする、捜査官？</h2><p class="sub">所持金 <b>${money(G.cash || 0)}</b></p>
    ${rows.map(r => { const got = (r.gun && have(r.id)) || (r.vest && o.vest); return `<div class="item"><div><b>${r.name}</b><small>${r.desc}</small></div>${got ? '<span>購入済み</span>' : `<button class="btn pri" data-id="${r.id}">${money(r.price)}</button>`}</div>`; }).join('')}
    <button class="btn" id="sclose" style="width:100%">閉じる</button></div>`, 'card wideC');
  s.querySelector('#sclose').onclick = () => s.close();
  s.querySelectorAll('[data-id]').forEach(b => b.onclick = async () => {
    const r = rows.find(q => q.id === b.dataset.id);
    if (!spend(r.price)) return;
    s.close();
    if (r.id === 'ammo') { Inv.refill(); toast('全ての銃に弾を補充した。', 'good'); }
    else if (r.vest) { o.vest = true; W.debug.P1.armor = 100; toast('防弾ベストを着た。撃たれてもアーマーが先に減る。', 'good', 5000); }
    else { await Inv.receive('銃砲店で購入', [r.id]); Inv.refill(); }
    save();
  });
}

// ---------- Clothes locker ----------
const OUTFIT_PRICE = { suit: 0, trench: 120, leather: 90, wind: 60, vest: 40 };
const GLASS_PRICE = { none: 0, aviator: 45, round: 30, shades: 35 };
function locker() {
  const o = owned(); o.outfits = o.outfits || ['suit', G.char.outfit || 'suit']; o.glasses = o.glasses || ['none', G.char.glasses || 'none'];
  const s = sheet(`<div class="shop"><small>支局のロッカー / 通信販売カタログ</small><h2>着替える</h2><p class="sub">所持金 <b>${money(G.cash || 0)}</b>　持っている服はタダで着替えられる。</p>
    <h3>服</h3><div class="chips">${OUTFITS.map(([id, n]) => `<button data-o="${id}" class="${(G.char.outfit || 'suit') === id ? 'on' : ''}">${n}${o.outfits.includes(id) ? '' : ` <em>${money(OUTFIT_PRICE[id])}</em>`}</button>`).join('')}</div>
    <h3>上着の色</h3><div class="chips">${COATS.concat(['#1f2226', '#d8d0ba']).map(c => `<button data-c="${c}" class="sw ${G.char.coat === c ? 'on' : ''}" style="background:${c}"></button>`).join('')}</div>
    <h3>眼鏡</h3><div class="chips">${GLASSES.map(([id, n]) => `<button data-g="${id}" class="${(G.char.glasses || 'none') === id ? 'on' : ''}">${n}${o.glasses.includes(id) ? '' : ` <em>${money(GLASS_PRICE[id])}</em>`}</button>`).join('')}</div>
    <button class="btn pri" id="lclose" style="width:100%">これで行く</button></div>`, 'card wideC');
  const apply = () => { W.setPlayer(); const z = W.zone(); if (z) z.scene.add(W.debug.P1.mesh); save(); };
  s.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const id = b.dataset.o; if (!o.outfits.includes(id)) { if (!spend(OUTFIT_PRICE[id])) return; o.outfits.push(id); } G.char.outfit = id; apply(); s.close(); locker(); });
  s.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { G.char.coat = b.dataset.c; apply(); s.close(); locker(); });
  s.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const id = b.dataset.g; if (!o.glasses.includes(id)) { if (!spend(GLASS_PRICE[id])) return; o.glasses.push(id); } G.char.glasses = id; apply(); s.close(); locker(); });
  s.querySelector('#lclose').onclick = () => s.close();
}

// ---------- Motor pool: paint, model, engine, and the patrol time trial ----------
const PAINT = [['#c9a860', '黄土色 (支給)'], ['#2b2e36', '黒'], ['#7a3c31', 'えんじ'], ['#50656f', '紺鼠'], ['#d7cfb8', 'クリーム'], ['#4f6e4a', '深緑']];
function applyCar() { const c = owned().car; if (c) W.setCar(c.color, c.type, c.engine); }
function motorPool() {
  const o = owned(); o.car = o.car || { color: '#c9a860', type: 'sedan', engine: 0 };
  const c = o.car, best = records().trial;
  const s = sheet(`<div class="shop"><small>ハーロウ支局 車両課 (内線)</small><h2>公用車</h2><p class="sub">所持金 <b>${money(G.cash || 0)}</b></p>
    <h3>塗装 (各 $50)</h3><div class="chips">${PAINT.map(([col, n]) => `<button data-p="${col}" class="${c.color === col ? 'on' : ''}"><i class="dot" style="background:${col}"></i>${n}</button>`).join('')}</div>
    <h3>車種</h3><div class="chips"><button data-t="sedan" class="${c.type === 'sedan' ? 'on' : ''}">公用セダン</button><button data-t="cop" class="${c.type === 'cop' ? 'on' : ''}">覆面パトカー ${o.cop ? '' : '<em>$800</em>'}</button></div>
    <h3>エンジン (最高速と加速)</h3><div class="chips">${[0, 1, 2].map(n => `<button data-e="${n}" class="${c.engine === n ? 'on' : ''}">${['標準', '強化', 'レース用'][n]}${(o.engine || 0) >= n ? '' : ` <em>${money([0, 500, 900][n])}</em>`}</button>`).join('')}</div>
    <h3>パトロール・タイムトライアル</h3><p class="sub">街の8か所のチェックポイントを公用車で回る。自己ベスト: <b>${best ? best.toFixed(1) + '秒' : 'まだなし'}</b>　記録を縮めると賞金。</p>
    <button class="btn pri" id="trial" style="width:100%">タイムトライアルに挑戦する</button>
    <button class="btn" id="mclose" style="width:100%">閉じる</button></div>`, 'card wideC');
  s.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { if (c.color === b.dataset.p || !spend(50)) return; c.color = b.dataset.p; applyCar(); save(); s.close(); motorPool(); });
  s.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const t = b.dataset.t; if (t === 'cop' && !o.cop) { if (!spend(800)) return; o.cop = true; } c.type = t; applyCar(); save(); s.close(); motorPool(); });
  s.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const n = +b.dataset.e; if ((o.engine || 0) < n) { if (!spend([0, 500, 900][n])) return; o.engine = n; } c.engine = n; applyCar(); save(); s.close(); motorPool(); });
  s.querySelector('#mclose').onclick = () => s.close();
  s.querySelector('#trial').onclick = () => { s.close(); runTrial(); };
}
const TRIAL = [[3, 3], [5, 3], [6, 3], [6, 5], [6, 6], [3, 6], [2, 6], [2, 4]];
async function runTrial() {
  if (W.busyIncident()) { toast('いまは別の事件に対応中だ。'); return; }
  await Rooms.exitNow();
  const s0 = W.roadPoint(3, 4);
  W.carAt(s0.x + 4, s0.z, Math.PI);
  W.sitInCar();
  toast('タイムトライアル開始！ 黄色い輪をくぐって、8か所を回れ。[Backspace] でやめる。', 'good', 6000);
  const pts = TRIAL.map(([a, b]) => { const p = W.roadPoint(a, b); return [p.x, p.z]; });
  const t = await W.timeTrial(pts);
  if (t == null) { toast('タイムトライアルを中断した。', ''); return; }
  const R = records(), prev = R.trial;
  if (!prev || t < prev) { R.trial = t; W.pay(prev ? 200 : 150, prev ? `新記録 ${t.toFixed(1)}秒` : `初完走 ${t.toFixed(1)}秒`); award(40, 'タイムトライアル'); }
  else toast(`記録 ${t.toFixed(1)}秒 (自己ベスト ${prev.toFixed(1)}秒)`, 'good', 5000);
  save();
}

// ---------- Range challenge and the arcade ----------
async function rangeRecord() {
  const r = await rangeChallenge();
  const R = records(), prev = R.range || 0;
  if (r.score > prev) { R.range = r.score; W.pay(prev ? 150 : 100, `射撃場の新記録 ${r.score}点`); award(30, '射撃の記録'); }
  else toast(`${r.score}点 (自己ベスト ${prev}点)`, 'good', 4500);
  save();
}
async function playArcade() {
  if (!spend(1)) return;
  const sc = await arcadeGame(records().arcade || 0);
  const R = records(), prev = R.arcade || 0;
  if (sc > prev) { R.arcade = sc; toast(`ハイスコア更新！ ${sc.toLocaleString()}点`, 'good', 4500); }
  if (sc >= 30000 && !owned().beatPhantom) { owned().beatPhantom = true; W.pay(250, 'PHANTOM-9 の記録を破った'); award(50, '伝説のハイスコア'); }
  save();
}

// ---------- Things to collect on the pavement ----------
const NEWS = [
  ['ハーロウ港、コンテナ取扱量が過去最高に', '新しいクレーン3基が稼働。港湾組合は「人手が足りない」と訴える。'],
  ['市長、地下鉄の延伸計画を発表', '完成は1991年の予定。「ハーロウを東海岸の玄関口に」。'],
  ['謎の停電、旧市街で3時間', '電力会社は「変電所の故障」と説明。住民からは不安の声。'],
  ['高校フットボール、ハーロウ北高が州大会へ', '最後のプレーで逆転のタッチダウン。'],
  ['ゲームセンター規制案、市議会で否決', '「子どもの遊び場を奪うな」と若者たちが市庁舎前に集まった。'],
  ['ダイナー「ルビーズ」創業30周年', 'コーヒーは今も25セント。店主メイベルの母が始めた店。'],
  ['港で密輸の疑い、税関が貨物を差し押さえ', '中身は「農業機械の部品」と申告されていた。'],
  ['ソ連の通商代表団、ハーロウを訪問', '港の視察と市長との会食。抗議の市民も。'],
  ['銀行強盗の被害、今年すでに5件', '警察は「同一グループの可能性」を否定せず。'],
  ['ハーロウ市立図書館に新しいコンピューター室', '子どもたちに大人気。BASICを学ぶ講座も始まる。'],
  ['大統領選挙、ハーロウでも激戦', '両陣営の集会に、のべ1万人が集まった。'],
  ['第9埠頭の倉庫、取り壊しが決定', '跡地にはショッピングモールが建つ予定だという。'],
];
const FILES = [
  ['未解決 #1961-07  消えた灯台守', '嵐の夜、灯台守が姿を消した。灯りはついたまま、扉には内側から鍵。'],
  ['未解決 #1966-02  港の金庫破り', '一晩で3つの金庫が開けられた。道具の跡はなし。犯人は番号を知っていた。'],
  ['未解決 #1969-11  赤いスーツケース', '駅のロッカーに残された赤いスーツケース。中身は誰のものでもない旅券が12冊。'],
  ['未解決 #1971-05  無線の声', '毎週木曜の深夜、警察無線に知らない男の声が数字を読み上げた。半年続いて止んだ。'],
  ['未解決 #1973-09  市庁舎の肖像画', '元市長の肖像画が盗まれ、1週間後に元の場所へ戻された。裏板が新しくなっていた。'],
  ['未解決 #1975-01  雪の足跡', '屋上で倒れていた男。雪には彼の足跡しかなかった。'],
  ['未解決 #1977-08  ジュークボックス', 'ダイナーのジュークボックスから、録音されていない曲が流れた夜。'],
  ['未解決 #1978-12  偽札工場', '見つかったのは印刷機と大量の紙だけ。偽札は1枚も出回っていない。'],
  ['未解決 #1980-03  二人の同じ男', '同じ日、同じ時刻に、2つの銀行で同じ顔の男が預金を引き出した。'],
  ['未解決 #1981-06  港のクレーン事故', '事故とされたが、操縦席のレバーは「止」の位置だった。'],
  ['未解決 #1982-10  消えた陪審員', '評決の前夜、陪審員が1人いなくなった。翌朝、裁判は無効になった。'],
  ['未解決 #1983-04  ネオンの暗号', 'ゲームセンターの看板の点滅が、モールス信号になっていたという通報。'],
];
let LOOT = null;
const makeLoot = () => {
  const r = rng(1984), out = [];
  for (let i = 0; i < 24; i++) {
    const cx = (r() - .5) * 560, cz = (r() - .5) * 560, p = W.walkSpot(cx, cz, 40, r);
    out.push({ id: i, kind: i % 2 ? 'file' : 'news', x: p.x, z: p.z, data: i % 2 ? FILES[i >> 1] : NEWS[i >> 1] });
  }
  return out;
};
W.onLoot = async l => {
  G.collected = G.collected || [];
  if (G.collected.includes(l.id)) return;
  G.collected.push(l.id); sfx.good();
  const news = G.collected.filter(i => i % 2 === 0).length, files = G.collected.length - news;
  await info(l.kind === 'file' ? '古い捜査ファイル' : 'ハーロウ・ガゼット 1984', `<b>${l.data[0]}</b><br><br>${l.data[1]}<br><br><span class="sub">集めた数: 新聞 ${news} / 12 ・ 未解決ファイル ${files} / 12</span>`, 'しまう');
  const n = G.collected.length;
  if (n % 6 === 0) { W.pay(200, `収集 ${n}/24`); award(40, '街の記録を集めた'); }
  if (n === 24) { W.pay(1000, 'ハーロウの記録をすべて集めた'); award(200, '街のすべてを知る捜査官'); }
  save();
};

// ---------- Hooking it all into the rooms ----------
FREE.office = [
  FREE.office[0],
  { x: -5.2, z: -4.3, label: '手配書の掲示板を見る', emote: 'reach', run: wantedBoard },
  { x: -6.5, z: -1.2, label: 'ロッカーで着替える', emote: 'reach', run: locker },
  { x: 3.1, z: -4.4, label: '内線で車両課に連絡する', emote: 'type', run: motorPool },
];
FREE.gun = [
  { x: 0, z: -2.45, label: '店で買い物をする (銃・弾・防具)', emote: 'reach', run: gunShop },
  { x: 5.7, z: 0, label: '奥の射撃場で記録に挑戦する', emote: 'reach', run: rangeRecord },
];
FREE.arcade = [{ x: 1.8, z: -3.9, label: 'ゲーム「STAR PATROL」で遊ぶ ($1)', emote: 'type', run: playArcade }];
const ROOM_TIPS = { office: '支局では、手配書の掲示板・ロッカー (着替え)・車両課の内線・パソコンが使える。', gun: '銃砲店では、武器や防具を買ったり、奥の射撃場で記録に挑戦できる。', arcade: 'ゲーム機で遊べる。PHANTOM-9 の記録 (30,000点) を破れるか？' };
W.onFreeRoom = key => { G.seen = G.seen || {}; const k = 'room_' + key; if (ROOM_TIPS[key] && !G.seen[k]) { G.seen[k] = 1; toast(ROOM_TIPS[key], 'good', 7000); } };

export const City = {
  start() {
    applyCar();
    LOOT = LOOT || makeLoot();
    W.placeLoot(LOOT.filter(l => !(G.collected || []).includes(l.id)));
    if (owned().vest) W.debug.P1.armor = 100;
    refreshStat();
  },
};
