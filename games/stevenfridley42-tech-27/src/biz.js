// 第3段階の仕組み：歌の広まり・番付・好敵手・依頼・後援者・宣伝役・祭典・新ジャンル（画面に依存しない）
(() => {
  const E = () => G.era(), B = G.biz = {};
  const base = { glv: {}, tlv: {}, open: null, res: {}, riv: null, rsongs: [], rank: {}, rankPrev: {}, board: [], comms: [], done: 0, trust: 0, patron: null, freedom: 100, pool: [], hired: [], books: [], awards: [], hist: [], yearBase: null, q: 0, qf: {}, seenPlace: {}, evSeen: {}, evLast: 0, weekNo: 0, top1: 0, rep: null, festIn: null, opt2: { report: 1 } };
  const up0 = G.upgrade; G.upgrade = S => { up0(S); const e = G.ERAS[S.era]; for (const k in base) if (!(k in S)) S[k] = JSON.parse(JSON.stringify(base[k])); if (!S.open) S.open = Object.keys(e.genres).filter(g => !e.genres[g].lock); if (!S.riv) { S.riv = {}; for (const r in e.rivals) S.riv[r] = { fame: e.rivals[r].fame, ab: e.rivals[r].ab }; } for (const s of S.songs) B.fixSong(s); if (!S.rsongs.length) for (let i = 0; i < 18; i++) S.rsongs.push(B.rivalSong(S, G.pick(Object.keys(e.rivals)), e, i)); if (!S.yearBase) S.yearBase = { earned: S.stat.earned, spent: S.stat.spent, fame: S.fame, fans: S.fans, songs: S.songs.length, shows: S.stat.shows }; return S; };
  B.fixSong = s => { const d = { city: {}, total: 0, week: 0, stock: 0, sold: 0, hon: 0, peak: 99, pub: 0, rev: 0, lv: 1, sx: 0 }; for (const k in d) if (!(k in s)) s[k] = typeof d[k] === 'object' ? {} : d[k]; return s; };
  G.genreOpen = g => G.S.open.includes(g); G.openGenres = () => Object.keys(E().genres).filter(G.genreOpen);
  G.lvOf = x => Math.floor(Math.sqrt((x || 0) / 2)) + 1; // 経験→段階
  G.cityOpen = c => G.fameRank() >= (E().cities[c].rank || 0);
  B.rivalTitle = (e, g, th) => G.pick(e.titleForm[g]).replace('{}', G.pick(e.titleParts[th]));
  B.rivalSong = (S, id, e, init) => { const r = e.rivals[id], open = r.g.filter(g => !e.genres[g].lock || (S.open && S.open.includes(g))), g = S.trend && Math.random() < .3 && (!e.genres[S.trend.genre].lock || S.open.includes(S.trend.genre)) ? S.trend.genre : G.pick(open.length ? open : [e.baseGenre || 'folk']); const ab = (S.riv && S.riv[id] ? S.riv[id].ab : r.ab); return { by: id, title: B.rivalTitle(e, g, G.pick(Object.keys(G.THEMES))), genre: g, pow: Math.round(ab * ab * G.rand(.2, 1.15) * (init !== undefined ? G.rand(.15, 1) : .5)), top: ab * ab * G.rand(.5, 1.3), age: init !== undefined ? Math.floor(G.rand(20)) : 0, peak: 99 }; };
  // ---- 曲が町でどれだけ好まれるか 0〜1.4 ----
  B.appeal = (s, cid) => { const c = E().cities[cid]; let t = 0, w = 0; for (const k in c.w) { w += c.w[k]; t += c.w[k] * s.r[k]; } return t / w / 100 * (1 + .16 * (c.like[s.genre] || 0)) * (.55 + .45 * s.luck) * (G.S.trend.genre === s.genre ? 1.15 : 1) * (s.master ? 1.15 : 1); };
  B.push = (s, cid, n) => { if (!G.cityOpen(cid)) return; if (cid === 'home') s.spread = Math.min(120, s.spread + n); else s.city[cid] = Math.min(120, (s.city[cid] || 0) + n); };
  B.heat = (s, cid) => cid === 'home' ? s.spread : s.city[cid] || 0;
  // ---- 毎週 ----
  B.week = () => {
    const S = G.S, e = E(), rep = { songs: [], sales: 0, tips: 0, sold: 0, news: [], agent: [], fans: 0, fame: 0 }; S.weekNo++;
    for (const s of S.songs) {
      B.fixSong(s); const prev = s.week, age = (S.elapsed - s.born) / 3; let sung = 0; const add = {};
      for (const cid in e.cities) {
        if (!G.cityOpen(cid)) continue; let h = B.heat(s, cid); const a = B.appeal(s, cid), cap = 12 + a * 105;
        if (h > 0) { h += h * (a * .2 * (1 - h / cap) - .022 - Math.min(.15, age * .0016)); if (s.stock > 0 && h < cap) h += .5; h = G.clamp(h, 0, 120); if (h < .6 && s.pub === 0) h = 0; if (cid === 'home') s.spread = h; else s.city[cid] = h; const n = h * c0(e.cities[cid].pop) * (.6 + a); sung += n; if (h > 22) for (const nb of e.cities[cid].near) if (G.cityOpen(nb)) add[nb] = (add[nb] || 0) + (h - 22) * .014 * (.4 + a); }
      }
      for (const nb in add) { const before = B.heat(s, nb); B.push(s, nb, add[nb]); if (before < 3 && B.heat(s, nb) >= 3) { rep.news.push(`『${s.title}』が${e.cities[nb].name}に届いた`); } }
      s.week = Math.round(sung); s.total += s.week; s.prev = prev;
      if (s.stock > 0) { const n = Math.min(s.stock, Math.max(s.week > 0 ? 1 : 0, Math.round(s.week * .05 * G.rand(.7, 1.3)))); s.stock -= n; s.sold += n; const m = n * 3; rep.sales += m; rep.sold += n; s.rev += m; if (s.stock === 0 && n) rep.news.push(`『${s.title}』の写しが売り切れた！`); }
      const tip = s.week * .0015; rep.tips += tip; s.rev += tip;
      const f = Math.sqrt(s.week) * .05; rep.fame += f; rep.fans += s.week * .0035;
      const h = e.honors[s.hon]; if (h && s.total >= h.at) { s.hon++; S.hist.push({ y: S.year, m: S.month, t: `『${s.title}』が「${h.name}」になった` }); rep.honor = rep.honor || []; rep.honor.push([s.id, h]); G.addFame(h.fame); S.sp += 1; }
    }
    for (const b of S.books) if (b.stock > 0) { const w = S.songs.filter(s => b.ids.includes(s.id)).reduce((t, s) => t + s.week, 0), n = Math.min(b.stock, Math.round(w * .012 * G.rand(.7, 1.3) + .4)); b.stock -= n; b.sold += n; rep.sales += n * 12; rep.sold += n; if (n && b.stock === 0) rep.news.push(`${e.biz.book}『${b.title}』が売り切れた！`); }
    // 宣伝役
    for (const a of S.hired) { const pubs = S.songs.filter(s => s.spread > 0 || s.pub).sort((x, y) => y.born - x.born).slice(0, 3); if (pubs.length) { const s = a.forte ? pubs.find(x => a.forte.includes(x.genre)) || pubs[0] : pubs[0], good = a.forte && a.forte.includes(s.genre) ? 1.5 : 1; if (Math.random() * 100 < a.ok) { const n = a.sk * .2 * good, cs = Object.keys(e.cities).filter(G.cityOpen); B.push(s, 'home', n * .5); B.push(s, G.pick(cs), n); G.addFame(a.sk * .05); rep.agent.push(`${a.name}が『${s.title}』を広めた`); if (a.grow) { a.sk = Math.min(70, a.sk + 1); a.ok = Math.min(92, a.ok + 1); } } else { rep.agent.push(`${a.name}の宣伝は空振りだった`); if (a.grow) a.sk += .4; } } }
    // 好敵手
    for (const r of S.rsongs) { r.age++; r.pow += (r.top - r.pow) * (r.age < 8 ? .16 : 0); if (r.age > 8) r.pow *= .95; }
    S.rsongs = S.rsongs.filter(r => r.pow > 12 || r.age < 8);
    for (const id in e.rivals) if (Math.random() < .16) { const s = B.rivalSong(S, id, e); S.rsongs.push(s); S.riv[id].ab = Math.min(96, S.riv[id].ab + e.rivals[id].grow * .8); S.riv[id].fame += S.riv[id].ab * 1.6; if (Math.random() < .5) rep.news.push(`${e.rivals[id].name}が新曲『${s.title}』を発表`); }
    while (S.rsongs.length < 14) S.rsongs.push(B.rivalSong(S, G.pick(Object.keys(e.rivals)), e, 1));
    // 番付
    S.rankPrev = S.rank; S.rank = {}; const ch = B.chart(); ch.forEach((c, i) => { if (c.s) { S.rank[c.s.id] = i + 1; if (i + 1 < c.s.peak) c.s.peak = i + 1; } else if (c.r && i + 1 < c.r.peak) c.r.peak = i + 1; });
    if (ch[0] && ch[0].s) { S.top1++; const g = ch[0].s.genre; if (S.top1 % 4 === 0 && S.trend.genre !== g) { S.trend = { genre: g, inst: e.insts[ch[0].s.inst].type, left: 7, mine: 1 }; rep.news.push(`あなたの『${ch[0].s.title}』から、${e.genres[g].name}の流行が生まれた！`); G.addFame(40); S.madeTrend = (S.madeTrend || 0) + 1; } }
    rep.songs = S.songs.filter(s => s.week > 0).sort((a, b) => b.week - a.week).slice(0, 5).map(s => ({ id: s.id, title: s.title, week: s.week, prev: s.prev || 0, rank: S.rank[s.id], was: S.rankPrev[s.id] }));
    rep.total = S.songs.reduce((t, s) => t + s.week, 0); if (S.patron) { S.patron.mood = G.clamp(S.patron.mood - .7, 0, 100); S.freedom = Math.max(0, S.freedom - .8); } else S.freedom = Math.min(100, S.freedom + 1.5);
    G.earn(rep.sales + rep.tips); G.addFame(rep.fame); S.fans += Math.floor(rep.fans + Math.random()); S.rep = rep;
    for (const c of S.comms) c.left--; const late = S.comms.filter(c => c.left < 0); if (late.length) { S.comms = S.comms.filter(c => c.left >= 0); S.trust = Math.max(0, S.trust - late.length * 2); rep.news.push(`${late[0].from}の依頼が期限切れになった…`); }
    return rep;
  };
  const c0 = p => p * .06;
  B.chart = () => { const S = G.S; return S.songs.filter(s => s.week > 0).map(s => ({ s, title: s.title, by: S.name, genre: s.genre, n: s.week, id: s.id })).concat(S.rsongs.map(r => ({ r, title: r.title, by: E().rivals[r.by].name, genre: r.genre, n: Math.round(r.pow) }))).sort((a, b) => b.n - a.n).slice(0, 20); };
  B.artists = () => { const S = G.S; return Object.entries(S.riv).map(([id, r]) => ({ id, name: E().rivals[id].name, n: Math.round(r.fame) })).concat([{ me: 1, name: S.name, n: Math.round(S.fame) }]).sort((a, b) => b.n - a.n); };
  // ---- 発表 ----
  B.copyCost = n => G.price(Math.round(n * 1.3 + 4)); B.bookCost = n => G.price(60 + n * 14); B.troupeCost = c => G.price(16 + Math.round(E().cities[c].pop / 5));
  B.publish = (s, n) => { G.pay(B.copyCost(n)); s.stock += n; const first = !s.pub; s.pub++; const p = (first ? 9 : 3) + Math.sqrt(n) * 1.2 * (1 + G.S.ab.promo / 150); B.push(s, 'home', p); const cs = Object.keys(E().cities).filter(c => c !== 'home' && G.cityOpen(c)), list = G.shuffle(cs).slice(0, n >= 100 ? 4 : n >= 30 ? 2 : 1); list.forEach(c => B.push(s, c, p * .7)); return list; };
  B.troupe = (s, c) => { G.pay(B.troupeCost(c)); s.pub = s.pub || 1; const n = 16 + G.S.ab.promo * .16 + B.appeal(s, c) * 14; B.push(s, c, n); return n; };
  B.makeBook = (title, ids) => { const S = G.S; G.pay(B.bookCost(ids.length)); const b = { id: S.books.length + 1, title, ids, stock: 40, sold: 0, y: S.year, m: S.month }; S.books.push(b); const ss = S.songs.filter(s => ids.includes(s.id)), gs = new Set(ss.map(s => s.genre)), ts = new Set(ss.map(s => s.theme)); b.unity = ts.size === 1 ? 'テーマの統一' : gs.size === 1 ? 'ジャンルの統一' : gs.size >= 3 ? '多彩な歌集' : ''; b.score = Math.round(ss.reduce((t, s) => t + G.compose.avg(s), 0) / ss.length * (b.unity ? 1.15 : 1)); for (const s of ss) { s.pub = s.pub || 1; for (const c in E().cities) B.push(s, c, (c === 'home' ? 8 : 5) + b.score * .1); } G.addFame(8 + b.score * .3); return b; };
  // ---- 依頼 ----
  B.rollBoard = () => { const S = G.S, e = E(), r = G.fameRank(); S.board = G.shuffle(e.commissions.filter(c => (c[3] || 0) <= r)).slice(0, 4).map(([from, text, q, rk]) => { const lv = 16 + r * 11 + Math.floor(G.rand(12)) + (rk || 0) * 5; return { from, text, theme: q.theme || null, genre: q.genre || (Math.random() < .25 ? G.pick(G.openGenres()) : null), key: q.key, min: Math.min(92, lv), weeks: 8 + Math.floor(G.rand(5)), pay: Math.round((18 + lv * 1.1) * (1 + (rk || 0) * .7)), fame: 4 + Math.round(lv * .25) * (1 + (rk || 0)) }; }); };
  B.accept = i => { const S = G.S, c = S.board.splice(i, 1)[0]; c.left = c.weeks; c.since = S.songNo; S.comms.push(c); };
  B.fits = (c, s) => (!c.theme || s.theme === c.theme) && (!c.genre || s.genre === c.genre) && s.r[c.key] >= c.min && s.id > c.since;
  B.deliver = (c, s) => { const S = G.S; S.comms.splice(S.comms.indexOf(c), 1); const over = s.r[c.key] - c.min, bonus = 1 + Math.min(.6, over / 60), m = Math.round(c.pay * bonus); G.earn(m); G.addFame(c.fame * bonus); S.trust++; S.done++; S.sp += .5; B.push(s, 'home', 6); return { m, fame: c.fame * bonus, over }; };
  // ---- 宣伝役 ----
  B.rollPool = () => { const S = G.S, e = E(), used = S.hired.map(h => h.name); S.pool = G.shuffle(e.agentKinds.filter(k => (k.rank || 0) <= G.fameRank())).slice(0, 4).map(k => ({ ...k, name: G.pick(e.agentNames.filter(n => !used.includes(n))), fee: Math.round(k.fee * G.rand(.85, 1.2)), sk: Math.round(k.sk * G.rand(.85, 1.2)), ok: Math.round(G.clamp(k.ok * G.rand(.92, 1.1), 20, 96)) })); };
  B.hireFee = (a, m) => G.price(Math.round(a.fee * m * (m >= 6 ? .8 : m >= 3 ? .9 : 1)));
  B.hire = (a, m) => { G.pay(B.hireFee(a, m)); G.S.hired.push({ ...a, months: m, total: m }); G.S.pool = G.S.pool.filter(x => x !== a); };
  // ---- 後援者 ----
  B.patronOk = id => { const p = E().patrons[id]; return G.fameRank() >= p.rank && G.S.title >= (p.title || 0); };
  B.setPatron = id => { G.S.patron = id ? { id, mood: 50, owe: 3, got: 0 } : null; };
  B.patronSong = s => { const S = G.S, p = S.patron; if (!p) return null; const ok = E().patrons[p.id].like.includes(s.genre); p.mood = G.clamp(p.mood + (ok ? 8 + G.compose.avg(s) * .18 : -7), 0, 100); if (ok) { p.owe = 3; S.freedom = Math.max(0, S.freedom - 3); } else S.freedom = Math.min(100, S.freedom + 6); return ok; };
  B.freeMul = () => G.S.freedom >= 60 ? 1 : .75 + G.S.freedom / 60 * .25;
  // ---- 新ジャンル ----
  B.canResearch = g => { const d = E().genres[g]; return d.lock && !G.genreOpen(g) && Object.entries(d.from).every(([k, n]) => G.lvOf(G.S.glv[k]) >= n); };
  B.research = g => { const S = G.S; S.res[g] = (S.res[g] || 0) + 22 + S.ab.crea * .35 + (G.has('pioneer') ? 14 : 0) + G.rand(8); G.tired(16); G.addAb('crea', .8); if (S.res[g] >= 100) { S.open.push(g); S.glv[g] = 1; G.addFame(60); S.sp += 2; S.hist.push({ y: S.year, m: S.month, t: `新しいジャンル「${E().genres[g].name}」を開拓した` }); S.trend = { genre: g, inst: S.trend.inst, left: 6, mine: 1 }; return true; } return false; };
  // ---- 好敵手との競演 ----
  B.duel = (id, ap) => { const S = G.S, r = S.riv[id], foe = r.ab * G.rand(.85, 1.2), win = ap >= foe; G.addAff(id, win ? 2 : 3); if (win) { G.addFame(10 + r.ab * .4); r.ab += .6; } else { r.fame += 20; } S.duels = (S.duels || 0) + (win ? 1 : 0); return { win, foe }; };
  // ---- 毎月・毎年 ----
  B.month = () => {
    const S = G.S, e = E(), ev = []; B.rollBoard(); B.rollPool();
    for (const a of S.hired) a.months--; for (const a of S.hired.filter(a => a.months <= 0)) ev.push({ t: 'agentEnd', a }); S.hired = S.hired.filter(a => a.months > 0);
    if (S.patron) { const p = S.patron, d = e.patrons[p.id]; G.earn(d.pay); ev.push({ t: 'patronPay', n: d.pay, name: d.name }); if (--p.owe < 0) { p.mood -= 14; ev.push({ t: 'patronAsk', name: d.name }); } if (p.mood >= 90 && !p.got) { p.got = 1; ev.push({ t: 'patronGift', id: p.id }); } if (p.mood <= 5) { ev.push({ t: 'patronEnd', name: d.name }); S.patron = null; } }
    if (S.month === 10) ev.push({ t: 'ranking' }); if (S.month === 11) { S.festIn = { y: S.year }; G.post({ from: e.biz.field, text: `今月の第3週・昼、丘の野外舞台で「${e.biz.festival}」が開かれます。王国じゅうの楽師が、いちばんの一曲を競います。` }); }
    if (S.month === 12 && S.festIn && !S.festIn.done) { S.festIn.done = 1; ev.push({ t: 'festMiss', win: B.festFoes()[0] }); }
    if (S.month === 1) { const y = S.yearBase, d = { y: S.year - 1, earned: S.stat.earned - y.earned, spent: S.stat.spent - y.spent, fame: S.fame - y.fame, fans: S.fans - y.fans, songs: S.songs.length - y.songs, shows: S.stat.shows - y.shows }; d.best = S.songs.slice().sort((a, b) => b.total - a.total)[0]; d.aw = []; const add = (n, sp) => { d.aw.push(n); S.sp += sp; }; if (d.songs >= 6) add('筆まめ賞（1年に6曲以上）', 1); if (d.shows >= 25) add('舞台の鉄人賞（1年に25回以上）', 1); if (d.best && d.best.total >= 1000) add(`年間愛唱歌『${d.best.title}』`, 2); if (S.hired.length || S.done >= 5) add('組合功労賞', 1); if (B.artists()[0].me) add('王国楽師番付 第一位', 3); S.awards.push(...d.aw.map(n => ({ y: d.y, n }))); ev.push({ t: 'yearEnd', d }); S.yearBase = { earned: S.stat.earned, spent: S.stat.spent, fame: S.fame, fans: S.fans, songs: S.songs.length, shows: S.stat.shows }; }
    return ev;
  };
  B.festFoes = () => { const S = G.S, e = E(); return Object.keys(e.rivals).map(id => { const songs = S.rsongs.filter(r => r.by === id).sort((a, b) => b.top - a.top); return { id, name: e.rivals[id].name, title: songs[0] ? songs[0].title : '無題', n: Math.round(S.riv[id].ab * G.rand(.8, 1.25)) }; }).sort((a, b) => b.n - a.n); };
  B.festAt = vid => vid === 'field' && G.S.month === 11 && G.S.week === 3 && G.S.slot === 1 && G.S.festIn && !G.S.festIn.done;
  B.festResult = (song, ap) => { const S = G.S, foes = B.festFoes(), all = foes.concat([{ me: 1, name: S.name, title: song.title, n: Math.round(ap) }]).sort((a, b) => b.n - a.n), place = all.findIndex(a => a.me) + 1; S.festIn.done = 1; const f = [160, 80, 45, 20, 10, 5][place - 1] * (1 + G.fameRank() * .4), m = [150, 70, 35, 10, 5, 0][place - 1]; G.addFame(f); G.earn(m); const aw = []; if (place === 1) aw.push('歌合戦 優勝'); if (song.r.tech >= 70) aw.push('技巧賞'); if (song.r.emo >= 70) aw.push('涙の賞'); if (song.r.orig >= 70) aw.push('新風賞'); aw.forEach(n => { S.awards.push({ y: S.year, n: `${n}『${song.title}』` }); S.sp += 1; }); for (const c in E().cities) B.push(song, c, place === 1 ? 26 : 12); S.hist.push({ y: S.year, m: 11, t: `${E().biz.festival} ${place}位『${song.title}』` }); return { all, place, f, m, aw }; };
  // ---- 4人の聴き手の評 ----
  B.judges = s => { const J = E().judges || [['marta', { pop: 3, emo: 1 }], ['guido', { orig: 2, art: 2, tech: 1 }], ['bene', { art: 3, emo: 1 }], ['lise', { pop: 2, emo: 2 }]]; return J.map(([id, w]) => { let t = 0, n = 0; for (const k in w) { n += w[k]; t += w[k] * s.r[k]; } const v = G.clamp(Math.round(1 + t / n / 100 * 9.6 + G.rand(-.7, .7) + (s.master ? 1 : 0)), 1, 10), k = Object.keys(w)[0]; return { id, v, t: v >= 9 ? G.pick(['震えたよ…！', '一生忘れない。', 'これは残る曲だ。']) : v >= 7 ? G.pick(['いいねえ、とてもいい。', 'もう一度聴きたい。', '胸に残るね。']) : v >= 5 ? G.pick(['悪くないよ。', 'もう少し' + G.RATE[k] + 'がほしいかな。', '次が楽しみ。']) : G.pick(['うーん、まだこれから。', G.RATE[k] + 'が足りないかも。', 'でも、あなたらしいよ。']) }; }); };
  B.grade = n => n >= 36 ? ['極', '#d8403c'] : n >= 31 ? ['秀', '#e0862c'] : n >= 25 ? ['優', '#c8a02c'] : n >= 18 ? ['良', '#4a9a5a'] : n >= 11 ? ['可', '#4a7ac0'] : ['並', '#8a7a6a'];
  // 経験（ジャンル・テーマ）
  B.gainExp = s => { const S = G.S, out = []; for (const [o, k, n] of [[S.glv, s.genre, E().genres[s.genre].name], [S.tlv, s.theme, G.THEMES[s.theme]]]) { const a = G.lvOf(o[k]); o[k] = (o[k] || 0) + 2 + G.compose.avg(s) / 40; const b = G.lvOf(o[k]); out.push({ n, a, b, x: o[k] }); } return out; };
})();
