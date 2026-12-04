// 状態・時間・お金・名声（画面に依存しない）
(() => {
  const KEY = 'ongakuka-save-';
  const E = () => G.ERAS[G.S.era];
  G.era = E;

  G.newGame = o => {
    const era = G.ERAS[o.era], bg = era.origins[o.origin];
    const ab = {}; for (const k in G.ABIL) ab[k] = 10 + (bg.ab[k] || 0);
    G.S = {
      v: 1, era: o.era, name: o.name, look: o.look, origin: o.origin,
      year: era.startYear, month: era.startMonth, week: 1, slot: 0, elapsed: 0,
      money: 40 + (bg.money || 0), st: 100, fame: 0, fans: 0, ab, home: era.home,
      inst: [era.startInst], equip: era.startInst, songs: [], proj: null, ideas: [], seenIdeas: [],
      aff: {}, talked: {}, evDone: {}, flags: {}, known: {}, used: {}, gameLog: [],
      tut: 0, trend: null, songNo: 0, debtWeeks: 0,
      stat: { earned: 0, spent: 0, shows: 0, talks: 0, best: 0 },
    };
    G.upgrade(G.S); G.newTrend(); G.S.trendNews = false;
    return G.S;
  };

  G.fameRank = (f = G.S.fame) => { let r = 0; G.FAME.forEach((x, i) => { if (f >= x.at) r = i; }); return r; };
  G.affTier = id => { const a = G.S.aff[id] || 0; let t = 0; G.AFF.forEach((x, i) => { if (a >= x[0]) t = i; }); return t; };
  G.affName = id => G.AFF[G.affTier(id)][1];
  G.season = (m = G.S.month) => m >= 3 && m <= 5 ? 0 : m >= 6 && m <= 8 ? 1 : m >= 9 && m <= 11 ? 2 : 3;
  G.money = n => `${n < 0 ? '−' : ''}${Math.abs(Math.round(n))}${E().coin}`;

  G.earn = n => { n = Math.round(n); G.S.money += n; G.S.stat.earned += n; };
  G.pay = n => { G.S.money -= n; G.S.stat.spent += n; };
  G.addAb = (k, amt) => { const S = G.S, b = Math.floor(S.ab[k]); S.ab[k] = G.clamp(S.ab[k] + amt * .8 * Math.max(.06, Math.pow(1 - S.ab[k] / 108, 1.35)), 0, 100); return Math.floor(S.ab[k]) - b; };
  G.stamina = d => { G.S.st = G.clamp(G.S.st + d, 0, 100); };
  // 疲れていると出来が落ちる
  G.cond = () => G.S.st >= 50 ? 1 : .7 + G.S.st / 50 * .3;
  G.addFame = n => { const a = G.fameRank(); G.S.fame += Math.max(0, n); const b = G.fameRank(); if (b > a) G.S.rankUp = b; };
  G.addAff = (id, n) => {
    if (G.has('charm')) n *= 1.4; const b = G.affTier(id); G.S.aff[id] = (G.S.aff[id] || 0) + n;
    return G.affTier(id) > b;
  };
  G.giveIdea = id => {
    const S = G.S; if (S.ideas.includes(id)) return 'have'; if (S.ideas.length >= 8) return 'full';
    S.ideas.push(id); if (!S.seenIdeas.includes(id)) S.seenIdeas.push(id); return 'ok';
  };
  G.newTrend = () => {
    const S = G.S, e = E(); const gs = (S.open || Object.keys(e.genres).filter(g => !e.genres[g].lock)).filter(g => !S.trend || g !== S.trend.genre);
    S.trend = { genre: G.pick(gs), inst: G.pick(Object.keys(e.instTypes)), left: 5 + Math.floor(G.rand(4)) }; S.trendNews = true;
  };

  // 時間を進める。起きたことを返す（画面側で見せる）
  G.advance = (n = 1) => {
    const S = G.S, ev = [];
    for (let i = 0; i < n; i++) {
      S.elapsed++; S.slot++;
      if (S.slot < 3) continue;
      S.slot = 0;
      const e = E(), food = e.foodCost + G.familyCost(), short = S.money < food;
      G.pay(Math.min(food, Math.max(0, S.money)));
      G.stamina(short ? 18 : e.homes[S.home].sleep + (G.homeFx().sleep || 0));
      G.weekMail();
      S.debtWeeks = short ? S.debtWeeks + 1 : 0;
      S.talked = {}; S.used = {};
      for (const s of S.songs) {
        for (const v in s.fresh) s.fresh[v] = Math.min(1, s.fresh[v] + .12);
      }
      ev.push({ t: 'week', short, food, rep: G.biz.week() });
      S.week++;
      if (S.week > 4) {
        S.week = 1; S.month++;
        const rent = e.homes[S.home].rent, owed = S.money < rent;
        G.pay(rent); if (S.money < 0) S.money = Math.max(S.money, -60);
        if (--S.trend.left <= 0) G.newTrend();
        if (S.month > 12) { S.month = 1; S.year++; ev.push({ t: 'year' }); }
        ev.push({ t: 'month', rent, owed, life: G.monthLife(), biz: G.biz.month() });
      }
    }
    return ev;
  };

  // --- 楽曲制作 ---
  const C = G.compose = {};
  C.compat = p => {
    const e = E(), g = e.genres[p.genre];
    const t = g.theme[p.theme] || 0, i = g.inst[e.insts[p.inst].type] || 0;
    const score = t + i; // -2..4
    return { score, mul: 1 + score * .085, mark: score >= 4 ? '◎ 見事な組み合わせ' : score >= 2 ? '○ よく合う' : score >= 0 ? '△ 無難' : '× かみ合わない' };
  };
  C.begin = o => { G.S.proj = { tempo: 1, form: 'aabb', acc: null, pts: {}, cards: [], ...o, phase: 0, r: { pop: 0, art: 0, orig: 0, tech: 0, emo: 0 }, ideas: [], master: false, seed: (Math.random() * 1e9) | 0 }; };
  // 1回（1コマ）で溜まる見込み
  C.totals = (p, idea) => {
    const fx = G.homeFx(), a = {}, e = E(), q = G.instQ(p.inst), g = e.genres[p.genre]; for (const k in G.S.ab) a[k] = G.S.ab[k] + (fx[k] || 0);
    const w = { pop: a.soc * .25 + a.promo * .35 + a.expr * .4, art: a.comp * .65 + a.expr * .35, orig: a.crea, tech: a.comp * .5 + a.play * .5, emo: a.expr * .8 + a.crea * .2 };
    const out = {}, ti = G.S.trend, m = C.compat(p).mul * G.cond();
    for (const k in w) {
      let v = (4.6 + w[k] * .17) * m * (g.lean[k] || 1);
      if (k === 'tech' || k === 'art') v += q * .9;
      if (k === 'pop' && ti.genre === p.genre) v *= 1.3;
      if (k === 'pop' && ti.inst === e.insts[p.inst].type) v *= 1.12;
      if (k === 'orig' && ti.genre === p.genre) v *= .85;
      const sk = (G.has('innovator') ? 1.06 : 1) * ((k === 'art' || k === 'tech') && G.has('genius') ? 1.12 : 1) * (k === 'orig' && G.has('sense') ? 1.15 : 1) * (k === 'emo' && G.has('heart') ? 1.15 : 1) * (k === 'pop' && G.has('catchy') ? 1.12 : 1) * (k === 'orig' && G.has('pioneer') && ti.genre !== p.genre ? 1.18 : 1);
      const lv = G.lvOf(G.S.glv[p.genre]) + G.lvOf(G.S.tlv[p.theme]) - 2, pt = 1 + ((p.pts && p.pts[k]) || 0) * .13 - .13;
      out[k] = (v * sk * (1 + lv * .025) + (fx.quality || 0) * .45) * (p.pts && Object.keys(p.pts).length ? pt : 1) * (k === 'orig' ? G.biz.freeMul() : 1);
    }
    const F = C.FORMS[p.form], A2 = p.acc && e.insts[p.acc]; if (F) for (const k in F.b) out[k] *= F.b[k]; if (p.tempo > 1) { out.pop *= 1.08; out.tech *= 1.06; out.art *= .94; } if (p.tempo < 1) { out.emo *= 1.08; out.art *= 1.06; out.pop *= .94; }
    if (A2) { const m2 = g.inst[A2.type] || 0; out.art += .6 + m2 * .8; out.tech += .5 + m2 * .5 + G.instQ(p.acc) * .25; } if (p.phase === 2 && p.wordMate) { out.emo += 3; out.pop += 2; }
    for (const c of p.cards.slice(p.phase, p.phase + 1)) for (const k in c.b) out[k] += c.b[k];
    if (idea) { const d = e.ideas[idea], x = d.theme === p.theme ? 1.5 : 1; for (const k in d.b) out[k] += d.b[k] * x; }
    return out;
  };
  C.FORMS = { aabb: { name: 'くり返し型', note: '覚えやすい　人気↑ 独創性↓', b: { pop: 1.1, orig: .92 }, f: ['a0', 'a1', 'b0', 'b1'] }, abac: { name: '物語型', note: '展開が豊か　感情表現↑ 人気↓', b: { emo: 1.1, pop: .94 }, f: ['a0', 'b0', 'a0', 'c1'] }, aab: { name: '歌曲型', note: '均整がとれる　芸術性↑ 感情表現↓', b: { art: 1.1, emo: .95 }, f: ['a0', 'a1', 'b1'] }, aba: { name: '円環型', note: '技が映える　技術性↑ 芸術性↓', b: { tech: 1.1, art: .95 }, f: ['a1', 'b0', 'a1'] }, abcd: { name: '気まぐれ型', note: '先が読めない　独創性↑↑ 人気↓↓', b: { orig: 1.18, pop: .86 }, f: ['a0', 'b0', 'c0', 'd1'] } };
  C.TICKS = 14;
  C.tick = (p, tot, r = Math.random) => {
    const keys = G.shuffle(Object.keys(tot), r).slice(0, 2), out = [];
    for (const k of keys) { const v = tot[k] / (C.TICKS * 2 / 5) * (.6 + r() * .8); p.r[k] = Math.min(100, p.r[k] + v); out.push([k, v]); }
    return out;
  };
  C.inspire = p => { p.master = true; for (const k in p.r) p.r[k] = Math.min(100, p.r[k] * (G.has('soul') ? 1.35 : 1.25) + 7); };
  C.inspireChance = () => (.015 + G.S.ab.crea * .0006) * (G.has('spark') ? 2.6 : 1);
  C.session = p => {
    p.phase++; G.tired(16); G.S.sp += .15;
    const up = {}; const grow = [['comp', 1.3], ['crea', .8], ['expr', .7]][p.phase - 1];
    up.comp = G.addAb('comp', .6); up[grow[0]] = (up[grow[0]] || 0) + G.addAb(grow[0], grow[1]);
    return up;
  };
  C.finish = p => {
    const S = G.S, c = C.compat(p), r = {}; for (const k in p.r) r[k] = Math.round(p.r[k]);
    const song = { id: ++S.songNo, title: p.title, theme: p.theme, genre: p.genre, inst: p.inst, r, seed: p.seed, master: p.master, luck: +(0.7 + Math.random() * .7).toFixed(2), spread: 0, plays: 0, fresh: {}, best: 0, born: S.elapsed, y: S.year, m: S.month, ideas: p.ideas, tempo: p.tempo, form: p.form, acc: p.acc, cards: (p.cards || []).map(c => c.seed), end: p.end, words: p.words || [] }; G.biz.fixSong(song);
    S.songs.push(song); S.known[p.genre + '-' + p.theme] = G.era().genres[p.genre].theme[p.theme] || 0;
    S.known[p.genre + '/' + E().insts[p.inst].type] = G.era().genres[p.genre].inst[E().insts[p.inst].type] || 0;
    S.proj = null; return { song, c };
  };
  C.avg = s => Object.values(s.r).reduce((a, b) => a + b, 0) / 5;

  // --- 演奏 ---
  G.perform = (vid, song, inst, mult = 1, ball = 0) => {
    const S = G.S, e = E(), v = e.venues[vid]; let w = 0, t = 0;
    for (const k in v.w) { w += v.w[k]; t += v.w[k] * song.r[k]; }
    const fresh = song.fresh[vid] ?? 1, iq = { type: e.insts[inst].type, q: G.instQ(inst) }, of = e.outfits[S.outfit];
    let ap = t / w * (1 + ((song.lv || 1) - 1) * .02) * (.75 + S.ab.play / 100 * .55) * (.55 + .45 * fresh) * G.cond() + iq.q * 1.2;
    const likes = v.like[song.genre] || 0; ap *= 1 + likes * .15;
    if (S.trend.genre === song.genre && !v.noTrend) ap *= 1.12;
    if (iq.type !== e.insts[song.inst].type) ap *= .88;
    ap *= (G.has('virtuoso') ? 1.1 : 1) * (1 + ((of && of.like[vid]) || 0) / 100) * mult; if (ball && (e.ballGenres || ['dance']).includes(song.genre)) ap *= 1.15;
    ap = G.clamp(ap * G.rand(.93, 1.07), 2, 130);
    const aud = Math.max(2, Math.round(v.cap * Math.min(1, v.base + G.famePow() / v.fame + song.spread / 400) * G.rand(.85, 1.1)));
    const money = Math.round((ball ? 1.5 : 1) * v.pay * (.35 + ap / 45) * (.6 + .4 * aud / v.cap));
    const fame = v.gain * (ap / 30) * (.5 + .5 * aud / v.cap) * (1 + S.ab.promo / 200) * (ball ? 1.7 : 1);
    const fans = Math.floor(aud * (ap / 100) * .28 * (G.has('star') ? 1.5 : 1) + G.rand());
    S.icond[inst] = Math.max(0, G.icond(inst) - 3); if (vid === 'castle') { S.castleShows++; G.addAff('king', ap > 55 ? 2 : 1); } S.sp += .1 + ap / 260;
    G.earn(money); G.addFame(fame); S.fans += fans; S.stat.shows++;
    song.plays++; song.fresh[vid] = Math.max(0, fresh - .22); song.best = Math.max(song.best, Math.round(ap));
    G.biz.push(song, 'home', ( aud * (song.r.pop / 100) * song.luck * .35 * (.5 + fresh / 2) * (G.has('trend') ? 1.4 : 1) * (G.has('catchy') ? 1.15 : 1)) * .55); if (v.carry) for (const c in e.cities) if (c !== 'home' && Math.random() < .5) G.biz.push(song, c, ap * .08); song.sx += 1 + ap / 50; song.lv = G.lvOf(song.sx);
    G.tired(18); S.stat.best = Math.max(S.stat.best, Math.round(ap));
    const up = { play: G.addAb('play', 1.1), expr: G.addAb('expr', .5), promo: G.addAb('promo', .5) };
    const tier = ap >= 75 ? 4 : ap >= 52 ? 3 : ap >= 34 ? 2 : ap >= 20 ? 1 : 0;
    return { ap, aud, money, fame, fans, up, tier, fresh };
  };

  // --- 保存 ---
  const store = () => { try { return globalThis.localStorage; } catch { return null; } };
  G.save = slot => { try { store().setItem(KEY + slot, JSON.stringify({ ...G.S, at: Date.now() })); return true; } catch { return false; } };
  G.load = slot => { try { const d = JSON.parse(store().getItem(KEY + slot)); return d && G.upgrade(d); } catch { return null; } };
})();
