// ===== 第15段階：自分の住まい。最初は借り部屋、お金をためて家を買い、増築して研究を強くする =====
const HOME_RENT = 3, HOME_PRICE = 280;
const HOME_UP = {
  study: { name: '書斎の改装', cost: 140, desc: '家での研究がすべて1.25倍' },
  library: { name: '書庫', cost: 180, desc: '研究室の「道具」の台が1つ増える（どこで研究しても）' },
  observatory: { name: '屋上の観測台', cost: 150, desc: '家での観察が1.6倍' },
  oratory: { name: '祈りの小部屋', cost: 110, desc: '家での瞑想が1.5倍' },
  bed: { name: '上等な寝台', cost: 90, desc: '家で休むと、回復が1.6倍' },
};
function homeOf() { const p = G && G.p; if (!p) return null; if (!p.home) p.home = { city: p.city, own: false, ups: [], spent: 0 }; return p.home; }
function homeHas(k) { const h = homeOf(); return !!(h && h.own && h.ups.includes(k)); }
function atHome() { return !!(ENG.inside && ENG.inside.B.b && ENG.inside.B.b.home); }
function homeName() { const h = homeOf(); return h.own ? 'わが家' : '借り部屋（宿の2階）'; }
function homeBld(id) {
  const h = homeOf(); if (!h || h.city !== id) return null;
  return { id: 'inn', type: 'inn', home: true, name: homeName(), desc: h.own ? '自分の家。机で研究し、寝台で休む。増築もできる。' : `宿の2階の小さな借り部屋。家賃は月${HOME_RENT}フローリン。`, cmds: [] };
}
// 住まいの変更を、町と部屋に反映する
function homeRefresh() {
  const t = ENG.town; if (!t) return;
  t.blds.forEach(B => { if (B.b && B.b.id === 'inn') { const hb = homeBld(t.id); if (hb) B.b = hb; else if (B.b.home) B.b = Object.assign({}, B.b, { home: false, name: '宿屋', desc: '旅の学者が泊まる宿。2階の部屋が書斎がわり。ここで研究ができる。' }); } });
  if (t.rooms) Object.keys(t.rooms).forEach(k => { if (k.startsWith('inn|')) delete t.rooms[k]; });
  if (ENG.inside && ENG.inside.B.b.id === 'inn') { const B = t.blds.find(B => B.b && B.b.id === 'inn'); if (B) enterRoom(B); }
}

// ---------- 部屋の中 ----------
function homeRoomDef() {
  const h = homeOf();
  if (!h.own) return { w: 8, d: 6, floor: 'wood', wall: 'plaster', win: 'small', spots: [[1, 1], [5, 3], [5, 1]], decor: [['candle', 3, 1], ['plant', 0, 5], ['shelf', 7, 0]], extras: [] };
  const decor = [['hearth', 4, 0], ['plant', 0, 8], ['chest', 11, 8]];
  if (h.ups.includes('library')) decor.push(['shelf', 0, 3], ['shelf', 0, 5], ['shelf', 9, 0], ['globe', 1, 7]);
  if (h.ups.includes('observatory')) decor.push(['astro', 10, 4], ['globe', 11, 6]);
  if (h.ups.includes('oratory')) decor.push(['altar', 6, 7], ['candle', 5, 7], ['candle', 8, 7]);
  if (h.ups.includes('study')) decor.push(['table', 2, 5, 0], ['candle', 3, 1], ['lectern', 6, 2]);
  return { w: 12, d: 9, floor: 'wood', wall: 'timber', win: 'arch', spots: [[1, 1], [8, 4], [6, 1]], decor, extras: [], rug: h.ups.includes('study') ? [3, 3, 4, 3, '#6a1e2a'] : null };
}
CMD_OBJ.home = ['chest', null]; CMD_OBJ.hrest = ['bed', null];
CMD.home = { get label() { return homeOf().own ? '家のこと（増築する）' : '家のこと（家を買う）'; }, run: () => homePanel() };
CMD.hrest = { get label() { return homeHas('bed') ? '上等な寝台で休む（よく回復）' : '自分の寝台で休む'; }, days: 30, run: () => rest() };
CMD.movehome = { label: 'この町に住まいを移す', run: () => moveHomePanel() };
const _roomCmdsH = roomCmds;
roomCmds = function (B) { if (B.b.home) return ['study', 'hrest', 'home']; const L = _roomCmdsH(B); return B.type === 'inn' ? L.concat(['movehome']) : L; };
const _buildRoomH = buildRoom;
buildRoom = function (B) {
  if (!B.b.home) return _buildRoomH(B);
  const keep = ROOM_DEF.inn; ROOM_DEF.inn = homeRoomDef();
  try { return _buildRoomH(B); } finally { ROOM_DEF.inn = keep; }
};

// ---------- 研究と休息 ----------
const _labPlaceH = labPlace;
labPlace = function () {
  if (!atHome()) return _labPlaceH();
  const h = homeOf(), all = homeHas('study') ? 1.25 : h.own ? 1.1 : 1, mod = {};
  ['lect', 'coll', 'disp', 'quaes', 'obs', 'med'].forEach(k => mod[k] = all);
  if (homeHas('observatory')) mod.obs *= 1.6;
  if (homeHas('oratory')) mod.med *= 1.5;
  const parts = []; if (all > 1) parts.push(`研究すべて${all}倍`); if (homeHas('observatory')) parts.push('観察が1.6倍'); if (homeHas('oratory')) parts.push('瞑想が1.5倍');
  return { key: 'inn', name: h.own ? 'わが家の書斎' : '借り部屋の机', scene: 'study', note: h.own ? `自分の家。${parts.join('・') || '研究が少し進みやすい'}。` : '狭いが自分の机だ。どの研究も標準どおり。家を買えば強くなる。', mod };
};
const _restH = rest;
rest = function () {
  const home = atHome() && homeHas('bed'), h0 = G.p.health;
  _restH();
  if (home) { const add = Math.round(Math.max(0, G.p.health - h0) * .6); G.p.health = Math.min(100, G.p.health + add); if (add) setTimeout(() => toast(`上等な寝台のおかげで、よく休めた（健康+${add}）`), 400); }
};

// ---------- 家のこと ----------
function homePanel() {
  const p = G.p, h = homeOf();
  if (!h.own) {
    return showModal({ title: `${homeName()} ― ${cName(h.city)}`, text: `宿の2階の小さな部屋を借りている。家賃は月${HOME_RENT}フローリン。\n\n家を買えば、家賃はいらなくなり、研究も少し進みやすくなる（1.1倍）。\nさらに書斎・書庫・観測台などを増築して、研究を強くできる。\n\n家の値段：${HOME_PRICE}フローリン（所持金 ${p.money}）`,
      choices: [{ label: `この町に家を買う（${HOME_PRICE}F）`, cls: p.money >= HOME_PRICE ? 'green' : 'gray', fn: () => { if (p.money < HOME_PRICE) return toast('お金が足りない。依頼の謝礼などでためよう。'); p.money -= HOME_PRICE; h.own = true; h.spent = HOME_PRICE; log(`${cName(h.city)}に家を買った。`); homeRefresh(); homeCeleb('家を買った', `${cName(h.city)}に、自分の家を手に入れた。`, '家賃はもういらない。箱（家のこと）から増築できる。'); } }, { label: '閉じる', cls: 'gray' }] });
  }
  const ups = Object.entries(HOME_UP);
  showModal({ title: `わが家 ― ${cName(h.city)}`, html: `<div class="hmlist">${ups.map(([k, u]) => `<div class="hm ${h.ups.includes(k) ? 'on' : ''}"><b>${u.name}</b><span>${u.desc}</span><em>${h.ups.includes(k) ? '✓ 完成' : `${u.cost}F`}</em></div>`).join('')}</div><div class="small" style="margin-top:6px">所持金 ${p.money}フローリン</div>`,
    choices: ups.filter(([k]) => !h.ups.includes(k)).map(([k, u]) => ({ label: `${u.name}を造る（${u.cost}F）`, cls: p.money >= u.cost ? 'green' : 'gray', fn: () => {
      if (p.money < u.cost) return toast('お金が足りない。');
      p.money -= u.cost; h.ups.push(k); h.spent += u.cost; log(`家に${u.name}を造った。`); homeRefresh(); homeCeleb('増築した', `${u.name}ができた。`, u.desc);
    } })).concat([{ label: '閉じる', cls: 'gray' }]) });
}
function moveHomePanel() {
  const p = G.p, h = homeOf(), city = p.city;
  if (h.city === city) return;
  const back = h.own ? Math.round(h.spent / 2) : 0;
  showModal({ title: `${cName(city)}に住まいを移す`, text: `いまの住まい：${cName(h.city)}の${homeName()}${h.own ? `\n移ると、いまの家と増築は手放す（${back}フローリンで売れる）。` : ''}\n\nこの町で部屋を借りるか、家を買うか。`,
    choices: [
      { label: `部屋を借りる（月${HOME_RENT}F）`, fn: () => { p.money += back; p.home = { city, own: false, ups: [], spent: 0 }; log(`住まいを${cName(city)}に移した（借り部屋）。`); homeRefresh(); toast(`${cName(city)}の宿の2階に部屋を借りた。`); } },
      { label: `家を買う（${HOME_PRICE}F）`, cls: p.money + back >= HOME_PRICE ? 'green' : 'gray', fn: () => { if (p.money + back < HOME_PRICE) return toast('お金が足りない。'); p.money += back - HOME_PRICE; p.home = { city, own: true, ups: [], spent: HOME_PRICE }; log(`${cName(city)}に家を買って移った。`); homeRefresh(); homeCeleb('家を買った', `${cName(city)}に、自分の家を手に入れた。`, '箱（家のこと）から増築できる。'); } },
      { label: 'やめておく', cls: 'gray' }] });
}
function homeCeleb(kind, title, note) {
  if (typeof celebrate === 'function') setTimeout(() => celebrate(`<div class="jkind">${kind}</div><div class="jtitle">${title}</div><div class="jnext">${note}</div>`, 'job'), 200);
  else toast(title);
  render();
}

// ---------- 家賃・はじまり ----------
const _monthTickH = monthTick;
monthTick = function () {
  _monthTickH.apply(this, arguments);
  if (!G || G.over) return; const h = homeOf();
  if (h && !h.own) { G.p.money = Math.max(0, G.p.money - HOME_RENT); }
};
const _newGameH = newGame;
newGame = function () { const r = _newGameH.apply(this, arguments); if (G && G.p) { G.p.home = null; homeOf(); homeRefresh(); } return r; };
// 先生の説明（初めて住まいに入ったとき）
HINTS.room_home = ['自分の住まい', 'ここがきみの住まいだ。最初は宿の2階の借り部屋で、家賃が月3フローリンかかる。\n・机で研究、寝台で休める\n・箱（家のこと）から、お金がたまったら家を買える。自分の家なら家賃はいらず、書斎・書庫・観測台などを増築して研究を強くできる\n・ほかの町の宿屋からは、住まいをその町へ移すこともできる\nお金は、依頼の手紙を果たすと多くもらえる。'];
const _hintKeyH2 = hintKey;
hintKey = function () { if (!UI.panel && atHome()) return 'room_home'; return _hintKeyH2(); };
