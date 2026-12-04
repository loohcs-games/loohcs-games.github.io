// 暮らしの仕組み：家・家具・スキル・手紙・衣装・爵位・結婚と家族（画面に依存しない）
(() => {
  const E = () => G.era();
  G.SKILLS = { // 全時代共通の特殊スキル
    spark: { name: '天才的なひらめき', cost: 4, need: { crea: 28 }, note: '制作中の「傑作」の確率が大きく上がる' }, virtuoso: { name: '卓越した演奏技術', cost: 4, need: { play: 32 }, note: '演奏の響き ＋10%' }, pioneer: { name: '時代の先駆者', cost: 5, need: { crea: 36, comp: 26 }, note: '流行と違うジャンルほど独創性が伸びる' }, charm: { name: '人たらし', cost: 3, need: { soc: 22 }, note: '親密度が上がりやすい' },
    genius: { name: '作曲の天才', cost: 5, need: { comp: 40 }, note: '制作で芸術性・技術性 ＋12%' }, sense: { name: '独創的な感性', cost: 5, need: { crea: 40 }, note: '制作で独創性 ＋15%' }, heart: { name: '胸をうつ歌心', cost: 4, need: { expr: 34 }, note: '制作で感情表現 ＋15%' }, catchy: { name: '耳に残る節', cost: 4, need: { promo: 26, expr: 20 }, note: '制作で人気 ＋12%、曲が広まりやすい' }, tough: { name: '旅で鍛えた体', cost: 3, need: {}, note: '行動の疲れが少し減る' }, rhythm: { name: '生まれながらの拍子', cost: 3, need: { play: 20 }, note: 'リズム遊びの判定が少し甘くなる' }, thrift: { name: 'やりくり上手', cost: 3, need: {}, note: '買い物が1割引きになる' }, family: { name: '家庭の音楽', cost: 3, need: {}, flag: 'married', note: '家族からの効果が1.5倍' } };
  G.COMBOS = { innovator: { name: '革新的な作曲家', of: ['genius', 'sense'], note: '5つの評価すべて ＋6%' }, star: { name: '舞台の申し子', of: ['virtuoso', 'charm'], note: '聴き手が1.5倍増える' }, soul: { name: '魂の語り部', of: ['heart', 'spark'], note: '傑作の伸びが大きくなる' }, trend: { name: '流行の仕掛け人', of: ['pioneer', 'catchy'], note: '曲の広まりが1.4倍' } };
  G.has = id => G.S.skills.includes(id) || (G.COMBOS[id] && G.COMBOS[id].of.every(k => G.S.skills.includes(k)));
  G.skillOk = id => { const d = G.SKILLS[id], S = G.S; return !S.skills.includes(id) && S.sp >= d.cost && Object.entries(d.need).every(([k, v]) => S.ab[k] >= v) && (!d.flag || (d.flag === 'married' && S.spouse)); };
  G.learn = id => { const S = G.S, b = Object.keys(G.COMBOS).filter(G.has); S.sp -= G.SKILLS[id].cost; S.skills.push(id); return Object.keys(G.COMBOS).filter(c => G.has(c) && !b.includes(c)); };
  G.price = n => Math.round(n * (G.has('thrift') ? .9 : 1));
  G.tired = n => { G.stamina(-n * (G.has('tough') ? .82 : 1)); };

  // 古い記録にも足りない項目を補う
  G.upgrade = S => {
    const e = G.ERAS[S.era], d = { skills: [], sp: 2, furn: null, store: [], outfit: 'plain', outfits: ['plain'], hairs: [], mail: [], reg: {}, regAt: {}, title: 0, titleCall: 0, castleShows: 0, icond: {}, rare: null, love: {}, dates: {}, gifts: {}, spouse: null, wed: null, kids: [], kidAsk: 0, suit: null, suitSeen: [], bouquet: 0, opt: { rhythm: 'normal', lag: 0 }, best: {}, ringBought: 0, invited: 0 };
    for (const k in d) if (!(k in S)) S[k] = d[k]; if (!S.baseLook) S.baseLook = { ...S.look }; if (!S.furn) S.furn = e.homes[S.home].plan.init.map(a => a.slice());
    if (!S.look.style) S.look.style = 'short'; return S;
  };
  G.lookNow = () => { const S = G.S, o = E().outfits[S.outfit] || {}; S.look = { ...S.baseLook, ...(o.v || {}) }; if (!S.look.top) S.look.top = S.baseLook.top; if (E().fits) { S.look.fit = S.look.dress ? E().fits.f || 'gown' : E().fits.m || 'frock'; if (S.look.dress && !(o.v && o.v.trim)) S.look.trim = '#e88aa0'; } return S.look; };
  G.unlocked = d => G.fameRank() >= (d.rank || 0) && G.S.title >= (d.title || 0);

  // ---- 家 ----
  const ACTS = { hearth: ['hearth', '暖炉', 'fire'], desk: ['desk', '曲を作る', 'quill'], bed: ['bed', '休む', 'bed'], fourposter: ['bed', '休む', 'bed'], chest: ['save', '記録する', 'save'], lutestand: ['practice', '稽古する', 'note'], mirror: ['mirror', '身支度', 'cloth'] };
  G.place = id => {
    const e = E(), S = G.S; if (id !== 'home') { const p = e.places[id], out = e.homes[S.home].out; if (!p.build || !p.build.some(b => b.home)) return p; return { ...p, build: p.build.map(b => !b.home ? b : id === out ? { ...b, to: 'home', label: 'わが家', door: b.hdoor } : { ...b, door: null }) }; }
    const h = e.homes[S.home], pl = h.plan; return { name: 'わが家', kind: 'room', home: true, ...pl, out: [h.out], bgm: 'home', obj: S.furn.map(([t, x, y]) => { const a = ACTS[t]; return [t, x, y, a ? { act: a[0], label: a[1], icon: a[2], flat: ['rug', 'rugred'].includes(t) } : { flat: ['rug', 'rugred'].includes(t) }]; }) };
  };
  G.homeFx = () => { const S = G.S, e = E(), fx = {}, add = (f, m = 1) => { for (const k in f) fx[k] = (fx[k] || 0) + f[k] * m; }, seen = {}; for (const [t] of S.furn) { const n = seen[t] = (seen[t] || 0) + 1; if (e.furn[t]) add(e.furn[t].fx, n === 1 ? 1 : n === 2 ? .4 : .1); } for (const s of G.homeSets()) add(s.fx); if (S.spouse && G.mate(S.spouse)) add(G.mate(S.spouse).perk, G.has('family') ? 1.5 : 1); if (S.bouquet > 0) add({ expr: 2, crea: 2 }); return fx; };
  G.homeSets = () => { const h = G.S.furn.map(f => f[0]); return E().sets.filter(s => s.need.every(n => h.includes(n))); };
  G.moveHome = id => { const S = G.S, e = E(), init = e.homes[id].plan.init, keep = []; const old = S.furn.map(f => f[0]).concat(S.store); const ess = ['bed', 'hearth', 'desk', 'chest', 'lutestand', 'mirror']; const extra = old.filter(t => !ess.includes(t)); S.home = id; S.furn = init.map(a => a.slice()); S.store = extra.slice(); for (const [t] of S.furn) { const i = S.store.indexOf(t); if (i >= 0) S.store.splice(i, 1); } return keep; };

  // ---- 爵位 ----
  G.titleNext = () => { const S = G.S, t = E().titles[S.title + 1]; if (!t) return null; return { t, ok: S.fame - (S.fameBase || 0) >= t.fame && (S.aff.king || 0) >= t.king && S.castleShows >= t.shows, need: [['名声', (S.fame - (S.fameBase || 0)) | 0, t.fame], ['王の信頼', Math.floor(S.aff.king || 0), t.king], ['王城での演奏', S.castleShows, t.shows]] }; };
  G.grantTitle = () => { const S = G.S, e = E(); S.title++; S.titleCall = 0; const got = []; for (const id in e.outfits) if (e.outfits[id].title === S.title) { if (!S.outfits.includes(id)) S.outfits.push(id); S.outfit = id; got.push('衣装「' + e.outfits[id].name + '」'); } for (const id in e.hairs) if (e.hairs[id].title === S.title) got.push('髪型「' + e.hairs[id].name + '」'); for (const id in e.hats) if (e.hats[id].title === S.title) got.push('かぶりもの「' + e.hats[id].name + '」'); const gi = e.titleGift[S.title]; if (gi && !S.inst.includes(gi)) { S.inst.push(gi); S.icond[gi] = 100; got.push('楽器「' + e.insts[gi].name + '」'); } for (const id in e.homes) if (e.homes[id].title === S.title) got.push('住まい「' + e.homes[id].name + '」'); G.lookNow(); return got; };

  // ---- 楽器の傷み ----
  G.icond = id => G.S.icond[id] ?? 100;
  G.instQ = id => { const c = G.icond(id); return E().insts[id].q * (c >= 50 ? 1 : .5 + c / 100) - (c < 25 ? 2 : 0); };
  G.repairCost = id => Math.max(2, Math.round((100 - G.icond(id)) * E().repair.per * (1 + E().insts[id].q * .12)));

  // ---- 手紙 ----
  const give = G.applyGift = g => { const S = G.S; if (!g) return; if (g.money) G.earn(g.money); if (g.st) G.stamina(g.st); if (g.fame) G.addFame(g.fame); if (g.ab) G.addAb(...g.ab); if (g.bouquet) S.bouquet = 4; };
  G.post = m => { G.S.mail.unshift({ y: G.S.year, m: G.S.month, read: 0, ...m }); if (G.S.mail.length > 60) G.S.mail.length = 60; };
  G.weekMail = () => {
    const S = G.S, e = E(); if (S.bouquet > 0) S.bouquet--; if (!S.songs.length) return;
    for (const r of e.regulars) { const n = S.reg[r.id] || 0; if (S.fans >= r.from && n < r.letters.length && S.elapsed - (S.regAt[r.id] ?? -99) >= 20 + n * 5 && Math.random() < .45) { S.reg[r.id] = n + 1; S.regAt[r.id] = S.elapsed; const last = n + 1 === r.letters.length; G.post({ from: r.name, text: r.letters[n], reg: r.id, no: n + 1, gift: last ? ['長年の感謝のしるし', r.gift] : null }); return; } }
    if (Math.random() < Math.min(.8, .08 + S.fans / 120)) { const s = G.pick(S.songs.slice().sort((a, b) => b.spread + b.plays - a.spread - a.plays).slice(0, 4)), pool = e.mail[s.theme].concat(e.mail.common), gf = Math.random() < .38 ? G.pick(G.fameRank() >= 2 && Math.random() < .4 ? e.mail.big : e.mail.gift) : null; G.post({ from: G.pick(['町の聴き手', '隣村の若者', '名もなき旅人', '市場の売り子', '羊飼いの子', '粉ひきの夫婦', '老いた仕立て屋', '見習い職人']), text: G.pick(pool).replace('{s}', s.title), gift: gf }); }
  };

  // ---- 結婚と家族 ----
  G.person = id => E().people[id] || E().suitors[id];
  G.canLove = id => !!E().mates[id] && !G.S.spouse;
  G.kidStage = k => { const a = (G.S.elapsed - k.born) / 144; return a < 1 ? 0 : a < 4 ? 1 : a < 7 ? 2 : 3; };
  G.KID = ['赤ん坊', '子ども', '若者', '一人前'];
  G.kidLook = k => { const s = G.kidStage(k); return { ...k.look, kid: s < 2, baby: s === 0, style: s === 0 ? 'bald0' : k.look.style }; };
  G.newKid = (name, adopt) => { const S = G.S, sp = G.person(S.spouse).look, b = S.baseLook, r = Math.random; const k = { name, born: S.elapsed - (adopt ? 144 : 0), music: 0, bond: 3, adopt, look: { hair: r() < .5 ? sp.hair : b.hair, skin: adopt ? G.pick(['#f2cfae', '#dcb08c', '#b07a52']) : r() < .5 ? sp.skin || '#eec6a0' : b.skin, style: G.pick(['short', 'messy', 'braid', 'long']), top: G.pick(['#5d8a9c', '#c07a5a', '#7a9a5a', '#a06a9a']), dress: r() < .5 } }; S.kids.push(k); return k; };
  G.kidName = () => G.pick(['ルネ', 'ミア', 'ユーリ', 'ノア', 'リタ', 'テオ', 'アリス', 'ジャン', 'エマ', 'ロイ'].filter(n => !G.S.kids.some(k => k.name === n)));
  G.familyCost = () => (G.S.spouse ? 3 : 0) + G.S.kids.length * 2;
  // 月の初めに起きること（画面側が順に見せる）
  G.monthLife = () => {
    const S = G.S, e = E(), ev = [];
    if (e.titles[S.title].pay) { G.earn(e.titles[S.title].pay); ev.push({ t: 'stipend', n: e.titles[S.title].pay }); }
    const tn = G.titleNext(); if (tn && tn.ok && !S.titleCall) { S.titleCall = 1; G.post({ from: '王家の使者', text: `王がそなたを召しておられる。王城の大広間へ参り、王に謁見せよ。（${tn.t.name}の位が授けられる）` }); ev.push({ t: 'call' }); }
    const b = e.balls[S.month]; S.invited = 0; if (b && G.fameRank() >= (e.venues[b[0]].rank || 0)) { S.invited = 1; G.post({ from: b[0] === 'plaza' ? '祭りの世話役' : e.venues[b[0]].name, text: `今月の第3週・夜、「${b[1]}」が開かれます。ぜひ演奏にお越しください。` }); }
    if (S.month % 3 === 0 && !S.rare) { const pool = Object.keys(e.insts).filter(i => e.insts[i].rare && !S.inst.includes(i)); if (pool.length) { S.rare = G.pick(pool); G.post({ from: '旅の商人ヤコポ', text: `めずらしい品が手に入った。「${e.insts[S.rare].name}」だ。${e.insts[S.rare].rare}銀貨で譲る。広場か酒場で声をかけてくれ。` }); } } else if (S.rare && S.month % 3 === 2) S.rare = null;
    if (!S.spouse && !S.wed && S.title >= 2 && !S.suit && Math.random() < .3) { const c = Object.keys(e.suitors).filter(i => !S.suitSeen.includes(i) && S.title >= e.suitors[i].title); if (c.length) { S.suit = G.pick(c); S.suitSeen.push(S.suit); ev.push({ t: 'suit', id: S.suit }); } }
    if (S.wed && S.wed.month <= 0) ev.push({ t: 'wedding' }); else if (S.wed) S.wed.month--;
    if (S.spouse) { S.kidAsk++; if (S.kidAsk >= 8 && S.kids.length < 3 && Math.random() < .35) { S.kidAsk = 0; ev.push({ t: 'kid' }); } }
    for (const k of S.kids) { const s = G.kidStage(k); if ((k.st ?? 0) < s) { k.st = s; ev.push({ t: 'grow', k, s }); } }
    return ev;
  };
})();
