// 第4段階の仕組み：楽器の持ち味と熟練、人生の目標、実績、あゆみ、伝記（画面に依存しない）
(() => {
  const E = () => G.era(), LG = G.legacy = {}, BKEY = 'ongakuka-bios';
  const base = { goal: null, goalsDone: [], goalFrom: {}, goalAsked: 0, goalSeen: {}, ach: {}, imast: {}, ballShows: 0, venueN: {}, peakFame: 0, peakFans: 0, hungry: 0, uid: null, ended: 0, marks: {}, heir: null };
  const up0 = G.upgrade; G.upgrade = S => {
    up0(S); const e = G.ERAS[S.era]; for (const k in base) if (!(k in S)) S[k] = JSON.parse(JSON.stringify(base[k])); if (!S.uid) S.uid = Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    if (!S.qv) { S.qv = 4; const id = e.questIds3[S.q]; S.q = S.q === 0 ? 0 : id ? e.quests.findIndex(q => q.id === id) : e.quests.length; }
    if (!S.marks.init) { S.marks.init = 1; const h = [{ y: e.startYear, m: e.startMonth, t: '城下町の門をくぐった' }]; const f = S.songs[0]; if (f) { h.push({ y: f.y, m: f.m, t: `はじめての曲『${f.title}』を書いた` }); S.marks.song1 = 1; } if (S.stat.shows) S.marks.show1 = 1; S.marks.rank = G.fameRank(S.fame); S.marks.spouse = S.spouse; S.hist = h.concat(S.hist).sort((a, b) => a.y - b.y || a.m - b.m); for (const s of S.songs) if (s.master) S.marks['m' + s.id] = 1; } return S;
  };
  const chron = LG.chron = t => { const S = G.S; S.hist.push({ y: S.year, m: S.month, t }); };
  // ---- 楽器 ----
  G.instTypesOwned = () => [...new Set(G.S.inst.map(i => E().insts[i].type))];
  G.instSetsDone = () => { const o = G.instTypesOwned(); return E().instSets.filter(s => s.need.every(n => o.includes(n))); };
  const hf0 = G.homeFx; G.homeFx = () => { const fx = hf0(); for (const s of G.instSetsDone()) for (const k in s.fx) fx[k] = (fx[k] || 0) + s.fx[k]; return fx; };
  G.mastLv = t => G.lvOf(G.S.imast[t]);
  G.practiceInst = (t, n) => { const S = G.S, a = G.mastLv(t); S.imast[t] = (S.imast[t] || 0) + n; const b = G.mastLv(t); if (b > a) (S.mastUp = S.mastUp || []).push([t, b]); };
  const C = G.compose, tot0 = C.totals; C.totals = (p, idea) => { const out = tot0(p, idea), e = E(), ty = e.insts[p.inst].type, tr = e.instTrait[ty]; for (const k in tr.b) out[k] += tr.b[k]; out.tech += Math.min(4, (G.mastLv(ty) - 1) * .45); return out; };
  const ses0 = C.session; C.session = p => { const e = E(); G.practiceInst(e.insts[p.inst].type, .5); if (p.acc && e.insts[p.acc]) G.practiceInst(e.insts[p.acc].type, .25); return ses0(p); };
  G.kidPartner = () => { const S = G.S, k = S.heir !== null && S.heir !== undefined && S.kids[S.heir]; return k && G.kidStage(k) >= 3 ? k : null; };
  const perf0 = G.perform; G.perform = (vid, song, inst, mult = 1, ball = 0) => {
    const S = G.S, e = E(), ty = e.insts[inst].type, k = G.kidPartner(), m = (1 + ((e.instTrait[ty].v[vid] || 0)) / 100) * (1 + Math.min(.16, (G.mastLv(ty) - 1) * .02)) * (k ? 1 + k.music / 1600 : 1);
    const r = perf0(vid, song, inst, mult * m, ball); G.practiceInst(ty, 1.2); S.venueN[vid] = (S.venueN[vid] || 0) + 1; if (ball) S.ballShows++; if (!S.marks.show1) { S.marks.show1 = 1; chron(`${e.venues[vid].name}で、はじめて人前で弾いた`); } return r;
  };
  const cr0 = G.biz.canResearch; G.hasType = t => G.instTypesOwned().includes(t); G.biz.canResearch = g => { const n = E().genres[g].needInst; return cr0(g) && (!n || n.some(G.hasType)); };
  G.giveInst = id => { const S = G.S; if (S.inst.includes(id)) return false; S.inst.push(id); S.icond[id] = 100; return true; };
  const un0 = G.unlocked; G.unlocked = d => un0(d) && (!d.goal || G.S.goalsDone.includes(d.goal));
  // ---- 記念碑のある広場 ----
  const pl0 = G.place; let cacheP = {}; G.place = id => { const p = pl0(id), S = G.S; if (id !== 'plaza' || !S || !S.goalsDone || !(S.goalsDone.includes('song') || S.stoneUp)) return p; return cacheP.b === p ? cacheP.r : (cacheP = { b: p, r: { ...p, obj: p.obj.concat([['monument', 11, 14, { act: 'monument', label: '歌碑', icon: 'star' }]]) } }).r; };
  // ---- 目標 ----
  LG.steps = id => E().goals[id].steps.map(([t, f]) => { const [n, m] = f(G.S); return { t, n: Math.min(n, m), raw: n, m, ok: n >= m }; });
  LG.ready = id => !!id && !G.S.goalsDone.includes(id) && LG.steps(id).every(s => s.ok) && E().goals[id].songs(G.S).length > 0;
  LG.choose = id => { const S = G.S; S.goal = id; if (S.goalFrom[id] === undefined) S.goalFrom[id] = S.songNo; chron(`人生の目標を「${E().goals[id].name}」と定めた`); };
  LG.finish = (id, song) => {
    const S = G.S, e = E(), g = e.goals[id], r = g.rw, got = []; S.goalsDone.push(id); S.goal = null; S.goalSong = S.goalSong || {}; S.goalSong[id] = song && song.title; chron(`「${g.final}」を果たし、${g.name}となった`);
    S.store.push(r.furn); got.push(`家具「${e.furn[r.furn].name}」`); if (!S.outfits.includes(r.outfit)) S.outfits.push(r.outfit); S.outfit = r.outfit; got.push(`衣装「${e.outfits[r.outfit].name}」`); if (G.giveInst(r.inst)) got.push(`楽器「${e.insts[r.inst].name}」`); if (id === 'legend') { S.baseLook.hat = 'laurelg'; got.push('かぶりもの「楽聖の月桂冠」'); }
    G.lookNow(); G.addFame(r.fame); G.earn(r.money); S.sp += r.sp; got.push(`名声 ＋${r.fame}`, G.money(r.money), `才能の芽 ＋${r.sp}`); S.awards.push({ y: S.year, n: g.name }); return got;
  };
  // ---- あゆみ（大切な出来事を書きとめる）----
  const af0 = G.addFame; G.addFame = n => { af0(n); const S = G.S; S.peakFame = Math.max(S.peakFame || 0, S.fame); };
  const gt0 = G.grantTitle; G.grantTitle = () => { const r = gt0(); chron(`王より「${E().titles[G.S.title].name}」の位を授かった`); return r; };
  const nk0 = G.newKid; G.newKid = (n, a) => { const k = nk0(n, a); chron(`${n}を家族に迎えた`); return k; };
  const mh0 = G.moveHome; G.moveHome = id => { const r = mh0(id); chron(`「${E().homes[id].name}」で暮らしはじめた`); return r; };
  const mb0 = G.biz.makeBook; G.biz.makeBook = (t, ids) => { const b = mb0(t, ids); chron(`歌集『${t}』をつくった`); return b; };
  const ff0 = C.finish; C.finish = p => { const r = ff0(p), S = G.S; if (!S.marks.song1) { S.marks.song1 = 1; chron(`はじめての曲『${r.song.title}』を書いた`); } if (r.song.master) chron(`傑作『${r.song.title}』を生んだ`); return r; };
  const ad0 = G.advance; G.advance = n => { const S = G.S, ev = ad0(n); if (ev.some(x => x.t === 'week' && x.short)) S.hungry = 1; return ev; };
  LG.watch = () => { const S = G.S, r = G.fameRank(); S.peakFans = Math.max(S.peakFans, S.fans); S.peakFame = Math.max(S.peakFame, S.fame); if (r > (S.marks.rank || 0)) { S.marks.rank = r; chron(`「${G.FAME[r].name}」と呼ばれるようになった`); } if (S.spouse && S.marks.spouse !== S.spouse) { S.marks.spouse = S.spouse; chron(`${G.person(S.spouse).name}と結ばれた`); } const t1 = S.songs.find(s => s.peak === 1); if (t1 && !S.marks.top1) { S.marks.top1 = 1; chron(`『${t1.title}』が王国歌番付の1位になった`); } };
  // ---- 実績 ----
  LG.achCheck = () => { const S = G.S, out = []; for (const a of E().achs) if (!S.ach[a.id]) { let ok = false; try { ok = !!(G.chTest ? G.chTest(a.t) : a.t(S)); } catch { } if (ok) { S.ach[a.id] = `${S.year}年${S.month}月`; S.sp += .3; out.push(a); } } return out; };
  // ---- 伝記 ----
  const top = (a, f) => a.slice().sort((x, y) => f(y) - f(x))[0], most = a => { const c = {}; a.forEach(k => c[k] = (c[k] || 0) + 1); return Object.keys(c).sort((x, y) => c[y] - c[x])[0]; };
  LG.epithet = S => { const e = E(); if (!S.songs.length) return '名もなき楽師'; const d = e.epithet, g = most(S.songs.map(s => s.genre)), t = most(S.songs.map(s => s.theme)); return `${d.theme[t]}${d.genre[g]}${d.rank[G.fameRank()]}`; };
  LG.after = S => { if (!S.songs.length) return null; const pow = s => Math.log10(s.total + 1) * .62 + (s.master ? .7 : 0) + G.compose.avg(s) / 100 + (s.luck - 1) * 1.1 + (s.hon || 0) * .12, s = top(S.songs, pow), v = pow(s), lv = v >= 5.2 ? 4 : v >= 4.3 ? 3 : v >= 3.3 ? 2 : v >= 2 ? 1 : 0; return { title: s.title, lv, text: E().after[lv](s.title, S.name) }; };
  LG.bio = () => {
    const S = G.S, e = E(), hit = top(S.songs, s => s.total), pop = top(S.songs, s => s.r.pop), best = top(S.songs, s => G.compose.avg(s)), fr = Object.entries(S.aff).filter(([id, a]) => a >= 5 && G.person(id)).sort((a, b) => b[1] - a[1]);
    return { uid: S.uid, era: S.era, eraName: e.name, name: S.name, look: { ...S.look }, from: `${e.startYear}年${e.startMonth}月`, to: `${S.year}年${S.month}月`, years: Math.floor(S.elapsed / 144), origin: e.origins[S.origin].name, epithet: LG.epithet(S), rank: G.FAME[G.fameRank()].name, title: S.title ? e.titles[S.title].name : '', songs: S.songs.length, masters: S.songs.filter(s => s.master).length, hit: hit && hit.total ? { t: hit.title, n: hit.total } : null, pop: pop ? { t: pop.title, n: pop.r.pop } : null, best: best ? { t: best.title, n: Math.round(G.compose.avg(best)) } : null, top: S.songs.slice().sort((a, b) => b.total - a.total).slice(0, 5).map(s => ({ t: s.title, g: e.genres[s.genre].name, n: s.total })), awards: S.awards.map(a => `${a.y}年 ${a.n}`), fans: Math.max(S.peakFans, S.fans), earned: Math.round(S.stat.earned), fame: Math.round(Math.max(S.peakFame, S.fame)), shows: S.stat.shows, bestShow: S.stat.best, friends: fr.slice(0, 8).map(([id]) => ({ name: G.person(id).name, role: G.person(id).role, look: G.person(id).look, tier: S.spouse === id ? '伴侶' : G.affName(id) })), met: Object.keys(S.aff).length, spouse: S.spouse ? G.person(S.spouse).name : '', kids: S.kids.map(k => k.name), genres: S.open.filter(g => e.genres[g].lock).map(g => e.genres[g].name), insts: S.inst.length, instAll: Object.keys(e.insts).length, ach: Object.keys(S.ach).length, achAll: e.achs.length, goals: S.goalsDone.map(g => e.goals[g].name), home: e.homes[S.home].name, hist: S.hist.slice(-80), after: LG.after(S), at: Date.now() };
  };
  LG.bios = () => { try { return JSON.parse(localStorage.getItem(BKEY)) || []; } catch { return []; } };
  LG.saveBio = () => { try { const b = LG.bio(), a = LG.bios(), i = a.findIndex(x => x.uid === b.uid); i >= 0 ? a[i] = b : a.push(b); localStorage.setItem(BKEY, JSON.stringify(a)); return b; } catch { return LG.bio(); } };
})();
