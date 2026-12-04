// 遊びの流れ：移動・会話・制作・演奏・暮らし
(() => {
  const U = G.ui, W = G.world, Q = G.game = {};
  const E = () => G.era(), me = () => ({ look: G.S.look, name: G.S.name });
  const upText = up => Object.entries(up).filter(([, v]) => v > 0).map(([k, v]) => `${G.ABIL[k]}＋${v}`).join('　');
  const showUps = up => Object.entries(up).forEach(([k, v], i) => v > 0 && setTimeout(() => U.popAt(W.me, `${G.ABIL[k]} ＋${v}`, '#ffe07a'), i * 350));

  // ---- 移動 ----
  Q.enter = async (id, pos, silent) => {
    U.lock(true); if (!silent) { G.audio.sfx('door'); await U.fade(); } W.load(id, pos); W.leaving = false; G.S.place = id; G.audio.bgm(G.place(id).bgm); if (!silent) await U.unfade(); U.lock(false); Q.tut('enter', id); if (!silent) await Q.firstVisit(id);
  };
  W.onLeave = async () => { const t = W.p.out[0], b = G.place(t).build.find(b => b.to === W.id), f = W.doorFront(b); await Q.enter(t, [f[0] + .5, f[1] + .5]); };
  Q.map = async () => {
    const e = E(), m = e.map, cur = G.place(W.id).kind === 'town' ? W.id : G.place(W.id).out[0];
    const to = await U.window(m.title + 'の地図', (b, close) => {
      const d = U.el('map'), c = G.pix.mk(820, 440); drawMap(c); d.append(c); b.append(d);
      for (const id in m.nodes) {
        const n = m.nodes[id], lock = G.fameRank() < (n.rank || 0), k = U.el('node' + (id === cur ? ' cur' : '')); k.style.left = n.px + '%'; k.style.top = n.py + '%';
        const h = U.el(id === cur ? 'main' : '', `${id === cur ? '★ ' : ''}${n.name}${lock ? '<small>門が閉じている</small>' : ''}`, 'button'); h.onclick = () => close([id]); k.append(h);
        if (!lock) { const row = U.el('sub'); for (const w of m.where[id]) { const bd = G.place(id).build.find(x => x.to === w && x.door); if (!bd || G.fameRank() < (bd.rank || 0)) continue; const q = U.el('', bd.label.replace(/「.*」/, ''), 'button'); q.prepend(G.pix.icon16(w === 'home' ? 'door' : bd.icon || 'door', 1.1)); q.onclick = () => close([id, w]); row.append(q); } k.append(row); } d.append(k);
      }
      b.append(U.el('center mute', '町の名を選ぶと通りへ、建物を選ぶと直接中へ入ります。移動で時間は減りません。')); const fit = () => d.style.setProperty('--ms', Math.min(1, d.clientWidth / 820)); fit(); new ResizeObserver(fit).observe(d);
    }, { size: 'wide', buttons: [['閉じる', null]] });
    if (!to) return; const n = m.nodes[to[0]]; if (G.fameRank() < (n.rank || 0)) { await U.say(null, n.deny); return; } const t = to[1] || to[0]; if (t !== W.id) await Q.enter(t);
  };
  const drawMap2 = (c, d) => {
    const x = c.getContext('2d'), P = G.pix, r = G.rng(8), sc = .46, at = (a, b) => [400 + (a - b) * 7.4, 60 + (a + b) * 3.7], g0 = Array.isArray(P.GC[d.land][0]) ? P.GC[d.land][P.season] : P.GC[d.land]; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.fillStyle = g0[0]; x.fillRect(0, 0, 820, 440); for (let i = 0; i < 2400; i++) { x.fillStyle = G.pick(g0, r); x.fillRect(r() * 820 | 0, r() * 440 | 0, 5, 2); }
    for (const [t, a, b, w, h] of d.areas) { let k = P.GC[t]; if (Array.isArray(k[0])) k = k[P.season]; P.poly(x, [at(a, b), at(a + w, b), at(a + w, b + h), at(a, b + h)], k[0]); for (let i = 0; i < w * h / 5; i++) { const p = at(a + r() * w, b + r() * h); x.fillStyle = k[1 + (i & 1)]; x.fillRect(p[0], p[1], 5, 2); } }
    const L = []; const put = (s, X, Y, w, dd) => L.push([X + w + Y + dd, () => { const [a, b] = at(X, Y); x.drawImage(s.c, a - s.ox * sc, b - s.oy * sc, s.c.width * sc, s.c.height * sc); }]); for (const [t, X, Y, w, dd] of d.build) put(P.building({ t, w, d: dd }), X, Y, w, dd); for (const [t, X, Y] of d.obj) put(P.obj(t), X, Y, 1, 1); for (let i = 0; i < 190; i++) { const X = -26 + r() * 98, Y = -12 + r() * 64; if (d.clear.some(([a, b, w, h]) => X > a && Y > b && X < a + w && Y < b + h) || (Y > 38 && X < 6)) continue; put(P.obj(G.pick(d.trees, r)), X, Y, 1, 1); }
    L.sort((a, b) => a[0] - b[0]).forEach(q => q[1]()); const g = x.createRadialGradient(410, 220, 190, 410, 220, 480); g.addColorStop(0, '#2a243400'); g.addColorStop(1, '#2a243470'); x.fillStyle = g; x.fillRect(0, 0, 820, 440);
  };
  const drawMap = c => {
    if (E().mapDraw) return drawMap2(c, E().mapDraw); const x = c.getContext('2d'), P = G.pix, r = G.rng(8), sc = .46, cx0 = 400, cy0 = 60, at = (a, b) => [cx0 + (a - b) * 7.4, cy0 + (a + b) * 3.7]; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.fillStyle = P.GC.grass[P.season][0]; x.fillRect(0, 0, 820, 440); for (let i = 0; i < 2600; i++) { x.fillStyle = G.pick(P.GC.grass[P.season], r); x.fillRect(r() * 820 | 0, r() * 440 | 0, 5, 2); }
    const area = (a, b, w, h, col) => P.poly(x, [at(a, b), at(a + w, b), at(a + w, b + h), at(a, b + h)], col);
    area(-30, 46, 120, 7, '#e8dcb0'); area(-30, 47, 120, 6, P.GC.water[0]); for (let i = 0; i < 90; i++) { const [a, b] = at(-28 + r() * 110, 47.5 + r() * 5); x.fillStyle = P.GC.water[2]; x.fillRect(a, b, 10, 2); }
    area(2, 30, 18, 15, P.GC.dirt[0]); area(0, 15, 15, 12, P.GC.cobble[0]); area(22, 38, 20, 8, P.GC.plank[0]); area(-14, 34, 13, 13, P.GC.grass[P.season][1]); area(-10, 4, 14, 9, P.GC.lawn[P.season][1]); area(14, 22, 4, 2, P.GC.dirt[1]); area(-2, 36, 5, 2, P.GC.dirt[1]); area(18, 40, 6, 2, P.GC.dirt[1]); area(4, 12, 2, 5, P.GC.dirt[1]); area(17, 17, 18, 18, P.GC.cobble[0]); area(20, 20, 12, 12, P.GC.flag[0]); area(36, 13, 18, 15, P.GC.gravel[0]); area(14, -2, 20, 14, P.GC.gravel[0]);
    area(10, 24, 10, 3, P.GC.dirt[1]); area(34, 21, 4, 3, P.GC.dirt[1]); area(24, 10, 3, 9, P.GC.dirt[1]); area(24, 34, 3, 22, P.GC.dirt[1]); area(16, 11, 22, 2, P.GC.water[0]); area(24, 11, 3, 2, P.GC.plank[0]);
    const B = (t, X, Y, w, d) => [X + w + Y + d, () => { const s = P.building({ t, w, d }), [a, b] = at(X, Y); x.drawImage(s.c, a - s.ox * sc, b - s.oy * sc, s.c.width * sc, s.c.height * sc); }], O = (t, X, Y) => [X + Y + 1, () => { const s = P.obj(t), [a, b] = at(X, Y); x.drawImage(s.c, a - s.ox * sc, b - s.oy * sc, s.c.width * sc, s.c.height * sc); }];
    const L = [B('scriptorium', 2, 16, 5, 5), B('guild', 8, 16, 7, 6), B('house1', 2, 23, 4, 3), B('innh', 25, 38, 6, 5), B('ware', 34, 39, 5, 4), B('mill', -12, 36, 4, 4), O('stagebig', -8, 42), O('bigtree', -4, 39), B('abbeyb', -7, 4, 8, 7), B('castle', 16, -1, 16, 8), B('church', 19, 17, 6, 6), B('shop', 16, 24, 4, 5), B('house1', 28, 17, 4, 4), B('house3', 33, 24, 4, 4), B('house2', 29, 31, 4, 4), B('manor', 41, 14, 8, 6), B('house4', 36, 14, 4, 4), B('villa', 50, 17, 4, 4), B('house4', 47, 23, 5, 4), B('hut', 5, 32, 4, 4), B('tavern', 12, 31, 6, 5), B('house2', 3, 39, 4, 4), B('house1', 10, 39, 4, 4), B('house3', 16, 39, 4, 4), O('fountain', 25, 25), O('stall1', 22, 29), O('stall2', 28, 27), O('well', 9, 36), O('fountain', 44, 24)]; for (let i = 0; i < 150; i++) { const X = -16 + r() * 88, Y = -10 + r() * 66; if ((X > -14 && X < 2 && Y > 33 && Y < 47) || (X > -2 && X < 16 && Y > 14 && Y < 28 && r() < .9) || (X > -9 && X < 3 && Y > 2 && Y < 13 && r() < .7)) continue; if ((X > 0 && X < 56 && Y > -3 && Y < 46) || (Y > 44 && Y < 55)) continue; L.push(O(G.pick(['tree', 'tree1', 'tree2', 'pine', 'bush'], r), X, Y)); }
    L.sort((a, b) => a[0] - b[0]).forEach(q => q[1]()); const g = x.createRadialGradient(410, 220, 190, 410, 220, 480); g.addColorStop(0, '#3a242400'); g.addColorStop(1, '#3a242470'); x.fillStyle = g; x.fillRect(0, 0, 820, 440);
  };

  // ---- 調べる・話す ----
  W.onUse = c => {
    if (W.paused) return; W.me.path = []; W.me.face = [c.x - W.me.x, c.y - W.me.y];
    if (c.kind === 'npc') return c.a.npc ? talk(c.a) : chat(c.a); if (c.kind === 'exit') return Q.map();
    if (c.kind === 'door') { if (G.fameRank() < (c.b.rank || 0)) return U.say(null, '扉は固く閉ざされている。'); return Q.enter(c.b.to); }
    return ACT[c.s.a.act](c.s.a, c.s);
  };
  const chat = async a => { a.talking = true; a.path = []; a.face = [W.me.x - a.x, W.me.y - a.y]; await U.say({ look: a.look, name: a.guard ? '衛兵' : '町の人' }, a.guard ? '異状なし。' : bark(true)); a.talking = false; };
  const bark = (full) => { const S = G.S, e = E(), hit = S.songs.filter(s => s.spread > 20); if (hit.length && Math.random() < .5) return G.pick(e.humBarks).replace('{s}', G.pick(hit).title); if (full && Math.random() < .25) return trendLine(); return G.pick(e.barks[G.fameRank()]).replace('{n}', S.name); };
  const trendLine = () => G.pick(E().trendTalk).replace('{g}', E().genres[G.S.trend.genre].name).replace('{i}', E().instTypes[G.S.trend.inst]);
  const gotIdea = async id => { if (!E().ideas[id]) return; const r = G.giveIdea(id), d = E().ideas[id]; if (r === 'ok') { G.audio.sfx('idea'); U.popAt(W.me, '着想！', '#ffe07a'); U.toast(`着想「${d.name}」を得た`); Q.tut('idea'); await U.say(null, `着想「${d.name}」を得た。\n${d.note}（${G.THEMES[d.theme]}の曲に合う）`); } else if (r === 'full') await U.say(null, '胸の中は着想でいっぱいだ。曲に使ってから、また来よう。'); return r; };
  const talk = async a => {
    if (a.fam === 'kid') return Q.kidTalk(a); const S = G.S, c = G.person(a.npc), id = a.npc; a.talking = true; a.path = []; a.face = [W.me.x - a.x, W.me.y - a.y]; const who = { look: c.look, name: c.name, sub: c.role + '・' + (S.spouse === id ? '伴侶' : G.affName(id)) };
    if (id === 'king' && S.titleCall) { await Q.ceremony(a); a.talking = false; return; }
    if (!S.talked[id]) {
      S.talked[id] = 1; S.stat.talks++; const first = !(id in S.aff), up = G.addAff(id, 1 + (Math.random() < S.ab.soc / 90 ? 1 : 0)); G.addAb('soc', .25); const t = G.affTier(id); U.popAt(a, '♥', '#ff8a9a');
      let l = S.spouse === id ? G.pick(E().homeLines.spouse.concat(c.lines.flat())) : first ? c.lines[0][0] : G.fameRank() >= 2 && Math.random() < .3 ? c.famous : Math.random() < .18 ? trendLine() : G.pick(c.lines.slice(Math.max(0, t - 1), t + 1).flat());
      await U.say(who, l); if (up) U.toast(`${c.name}と「${G.affName(id)}」になった`);
      const ev = (c.ev || []).findIndex((v, i) => S.aff[id] >= v.at && !S.evDone[id + i]);
      if (ev >= 0 && !(c.ev[ev].idea && S.ideas.length >= 8)) { const v = c.ev[ev]; S.evDone[id + ev] = 1; await U.say(who, v.text); if (v.ab) { const n = G.addAb(v.ab[0], v.ab[1]); showUps({ [v.ab[0]]: Math.max(1, n) }); U.toast(`${G.ABIL[v.ab[0]]}が上がった`); } if (v.st) G.stamina(v.st); if (v.fame) G.addFame(v.fame); if (v.spread && S.songs.length) { const s = S.songs.slice().sort((x, y) => y.spread - x.spread)[0]; s.spread += v.spread; U.toast(`『${s.title}』が隣町に広まった`); } if (v.inst && G.giveInst(v.inst)) { G.audio.sfx('rank'); U.toast(`楽器「${E().insts[v.inst].name}」を譲り受けた！`); } if (v.idea) await gotIdea(v.idea); }
    } else await U.say(who, G.pick(c.lines.slice(0, G.affTier(id) + 1).flat()));
    await Q.talkMenu(id, a, c, who);
    a.talking = false; await afterEvents();
  };

  // ---- 時間 ----
  const passTime = async (fn, n = 1) => { U.lock(true); if (fn) await fn(); const before = G.S.slot, ev = G.advance(n); await turnOver(ev); U.lock(false); };
  const turnOver = async ev => {
    const S = G.S, e = E(); const week = ev.some(x => x.t === 'week'), month = ev.find(x => x.t === 'month');
    if (week) { const sh = ev.find(x => x.t === 'week').short; await U.fade(`${S.year}年 ${S.month}月 第${S.week}週${month ? '\n' + e.months[S.month] : ''}`, month ? 1900 : 750); if (sh) U.toast('食費が足りず、ひもじい週だった'); else U.toast(`暮らしの費え ${G.money(ev.find(x => x.t === 'week').food)}を払った`); if (month) { U.toast(month.owed ? '家賃が払いきれなかった…働いて返そう' : `家賃 ${G.money(month.rent)}を払った`); S.prompted = 0; } G.save('auto'); }
    else { await U.fade(G.SLOTS[S.slot], 350); }
    const pos = [W.me.x, W.me.y], lo = G.place(W.id); W.load(W.id, lo.kind === 'room' && (pos[0] > lo.w || pos[1] > lo.h) ? lo.start : pos); if (week && S.slot === 0) { G.audio.sfx('bell'); if (W.id !== 'home' && G.place(W.id).kind !== 'town') W.load(W.id, W.p.start); } await U.unfade();
    if (S.trendNews && month) { S.trendNews = false; U.toast('町の流行が変わったらしい。誰かに聞いてみよう'); }
    const nm = S.mail.filter(m => !m.read).length; if (week && nm) U.toast(`未読の手紙が${nm}通ある`); if (week) await Q.report(ev.find(x => x.t === 'week').rep); if (month) { await Q.lifeEvents(month.life); await Q.bizEvents(month.biz); } await Q.maybeEvent();
    if (S.st < 20) U.toast('疲れがたまっている。休んだほうがよさそうだ');
    await afterEvents();
  };
  const afterEvents = async () => { const S = G.S; if (S.rankUp) { const r = S.rankUp; S.rankUp = 0; G.audio.sfx('rank'); await U.window('名が広まった', b => { b.innerHTML = `<div class="center"><p class="mute">あなたは今日から</p><p class="big" style="color:var(--acc)">${G.FAME[r].name}</p><p>${['', '貴族街の門が開いた。リンデ伯爵の屋敷で演奏できる。\n楽器工房に新しい品が並んだ。', '王城への橋が下りた。大広間で演奏できる。\n町の人があなたに気づき、集まってくる。', '遠い国からも、あなたの名を聞きつけて人が来る。', 'あなたの名は、歌のなかで生きつづける。'][r].replace('\n', '<br>')}</p></div>`; }, { size: 'small' }); W.populate(); } };
  const need = (st, name) => { if (G.S.st < st) { U.say(null, `${name}には体力が足りない。休もう。`); return false; } return true; };

  // ---- 場所の行動 ----
  const ACT = {
    async spot(a) { const S = G.S, k = 'spot' + a.idea; if (S.used[k]) return U.say(null, a.say); S.used[k] = 1; if (a.st) G.stamina(a.st); await U.say(null, a.say); if (!S.ideas.includes(a.idea) && (!S.seenIdeas.includes(a.idea) || Math.random() < .5)) await gotIdea(a.idea); else { G.addAb('crea', .15); U.toast('心が少し軽くなった'); G.stamina(3); } },
    async hearth() {
      const S = G.S, opts = [{ v: 'play', label: '火のそばで弾く', note: '1コマ。自分のためだけに弾く。体力＋18、表現力が少し上がる' }, { v: 'look', label: '火を眺める' }]; const k = await U.choose('暖炉', opts);
      if (k === 'play') await passTime(async () => { W.me.pose = 'play'; const s = S.songs.length ? G.pick(S.songs) : null; G.audio.play(s ? G.songSpec(s) : { seed: 31 + S.elapsed, theme: 'night', style: 'court', meter: 4, bpm: 66, inst: E().insts[S.equip].type, quality: 20 }, { vol: .7, tag: 'hearth' }); for (let i = 0; i < 8; i++) { U.popAt(W.me, '♪', '#ffe9a8'); await G.wait(550); } W.me.pose = null; G.stamina(18); showUps({ expr: G.addAb('expr', .7) }); await U.say(null, G.pick(['ぱちぱちと、火が拍子をとる。誰に聴かせるでもない、いい夜だ。', '指が勝手に動く。名声とは関係のない、ただの音楽。', '外は風。ここには火と、弦の音だけがある。'])); if (!S.ideas.includes('hearth') && Math.random() < .5) await gotIdea('hearth'); G.audio.bgm('home'); });
      if (k === 'look') { U.say(null, '炎を見ていると、今日会った人の顔がひとりずつ浮かんでくる。'); }
    },
    async bed() { const k = await U.choose('寝床', [{ v: 1, label: 'ひと眠りする', note: '1コマ。体力＋42' }, { v: 2, label: '次の週の朝まで眠る', note: `残り${3 - G.S.slot}コマを休む` }]); if (!k) return; const n = k === 2 ? 3 - G.S.slot : 1; await passTime(async () => { G.stamina(42 * n); }, n); },
    async save() { const opts = [1, 2, 3].map(i => { const d = G.load(i); return { v: i, label: `記録 ${i}`, note: d ? `${d.name}　${d.year}年${d.month}月　${G.rankName(d)}` : 'まだ記録がない' }; }); const k = await U.choose('どこに記録しますか？', opts); if (k) { if (G.load(k)) { const y = await U.choose('上書きしますか？', [{ v: 1, label: '上書きする' }]); if (!y) return; } U.toast(G.save(k) ? '人生を記録した' : '記録できませんでした'); } },
    async practice() { const S = G.S, k = await U.choose('稽古', [{ v: 'play', label: '指の稽古', note: '演奏が上がる' }, { v: 'comp', label: '旋律の書き写し', note: '作曲が上がる' }, { v: 'expr', label: '声と間の稽古', note: '表現力が上がる' }, { v: 'crea', label: '気ままに音を探す', note: '創造力が上がる' }, { v: 'promo', label: '口上の稽古', note: '宣伝力が上がる' }], { right: '1コマ・体力14' }); if (!k || !need(14, '稽古')) return; await passTime(async () => { W.me.pose = 'play'; G.audio.play({ seed: Date.now() & 65535, theme: 'nature', style: 'folk', meter: 4, bpm: 108, inst: E().insts[S.equip].type, quality: S.ab.play }, { vol: .6 }); for (let i = 0; i < 5; i++) { U.popAt(W.me, '♪', '#cfe8ff'); await G.wait(450); } W.me.pose = null; G.tired(14); S.qf.train = 1; G.practiceInst(E().insts[S.equip].type, 1); const n = G.addAb(k, 2 + (G.homeFx()[k] || 0) * .05); showUps({ [k]: n }); if (!n) U.toast('あと少しで、何かつかめそうだ'); await G.wait(700); G.audio.bgm(W.p.bgm); }); },
    async bar(a, s) {
      const S = G.S, k = await U.choose('酒場の帳場', [{ v: 'eat', label: '温かいスープを食べる（6銀貨）', note: '時間は減らない。体力＋16（週に一度）', off: S.used.eat || S.money < 6 }, { v: 'work', label: '店の手伝いをする', note: '1コマ・体力16。15銀貨ほどもらえる。社交性も上がる' }]);
      if (k === 'eat') { S.used.eat = 1; S.qf.eat = 1; G.pay(6); G.stamina(16 + 0); G.audio.sfx('coin'); U.toast('体の芯まで温まった'); Q.tut('eat'); }
      if (k === 'work' && need(16, '手伝い')) await passTime(async () => { await U.fade(G.pick(['皿を洗い、樽を運び、客の愚痴を聞いた。', '走りまわって、気がつけば店じまい。', '注文を三つ間違えたが、みんな笑って許してくれた。']), 1000); G.tired(16); const m = 13 + Math.floor(G.rand(5)) + Math.floor(S.ab.soc / 20); G.earn(m); G.audio.sfx('coin'); U.toast(`${G.money(m)}を受け取った`); showUps({ soc: G.addAb('soc', 1) }); G.addAff('marta', .5); if (Math.random() < .25) await gotIdea(G.pick(['soldier', 'road', 'market'].filter(i => !S.ideas.includes(i)).concat('hearth'))); });
    },
    async jobwood() { const k = await U.choose('作業台', [{ v: 1, label: '親方を手伝う', note: '1コマ・体力16。13銀貨ほど。演奏と創造力が少し上がる' }]); if (k && need(16, '手伝い')) await passTime(async () => { await U.fade('板を削り、膠を煮る。木の匂いが袖にしみこんだ。', 1000); G.tired(16); const m = 11 + Math.floor(G.rand(5)); G.earn(m); G.audio.sfx('coin'); U.toast(`${G.money(m)}を受け取った`); showUps({ play: G.addAb('play', .6), crea: G.addAb('crea', .6) }); G.addAff('otto', .5); }); },
    async pray() { const S = G.S; if (S.used.pray) return U.say(null, '静けさが、音のように満ちている。'); S.used.pray = 1; G.stamina(8); await U.say(null, '目を閉じる。色硝子の光が、まぶたの裏で揺れている。'); if (!S.ideas.includes('window') && (!S.seenIdeas.includes('window') || Math.random() < .5)) await gotIdea('window'); else if (!S.ideas.includes('bell') && Math.random() < .6) await gotIdea('bell'); },
    async shop() {
      const S = G.S, e = E(); for (; ;) {
        const list = Object.entries(e.insts).filter(([, d]) => d.price && G.fameRank() >= (d.rank || 0)); if ((S.aff.otto || 0) >= 25 && !S.inst.includes('luteo')) list.push(['luteo', { ...e.insts.luteo, price: 480 }]); const k = await U.choose('楽器工房', list.map(([id, d]) => ({ v: id, label: `${d.name}　${S.inst.includes(id) ? '（持っている）' : G.money(G.price(d.price))}`, note: `${e.instTypes[d.type]}・質${d.q}　${d.note}` })), { right: '所持 ' + G.money(S.money), cancel: '店を見てまわる', size: '' }); if (!k) { G.audio.bgm(W.p.bgm); return; }
        const d = { ...e.insts[k], price: G.price(e.insts[k].price || 480) }, own = S.inst.includes(k), c = await U.choose(d.name, [{ v: 'try', label: '試しに弾いてみる', note: '時間は減らない' }, { v: 'buy', label: own ? '持っている' : `買う（${G.money(d.price)}）`, off: own || S.money < d.price }, ...(own ? [{ v: 'eq', label: '演奏で使う楽器にする', off: S.equip === k }] : [])], { html: `<p>${d.note}<br><span class="mute">${e.instTypes[d.type]}・質${d.q}。質が高いほど、芸術性・技術性と演奏の出来が上がる。</span></p>`, cancel: '戻る' });
        if (c === 'try') G.audio.play({ seed: G.hash(k), theme: 'nature', style: 'court', meter: 4, bpm: 96, inst: d.type, quality: 60 }, { vol: .8 });
        if (c === 'buy') { G.pay(d.price); S.inst.push(k); S.equip = k; G.audio.sfx('rank'); U.toast(`${d.name}を手に入れた！`); } if (c === 'eq') { S.equip = k; U.toast(`${d.name}を手に取った`); }
      }
    },
    stage: (a, s) => perform(a.venue, s),
  };

  // ---- 演奏 ----
  const perform = async (vid, st) => {
    const S = G.S, e = E(), v = e.venues[vid]; if (G.fameRank() < (v.rank || 0)) return U.say(null, 'まだここでは弾かせてもらえない。'); const ball = Q.ballAt(vid), fest = G.biz.festAt(vid); if (!v.slots.includes(S.slot) && !ball) return U.say(null, `ここで演奏できるのは${v.slots.map(i => G.SLOTS[i]).join('と')}だけだ。`);
    if (!S.songs.length) return U.say(null, 'まだ披露できる曲がない。家の机で曲を書こう。'); if (S.used['show' + vid] && !fest) return U.say(null, 'この週は、もうここで弾いた。続けて弾いては安っぽくなる。'); if (!need(18, '演奏')) return;
    const id = await U.choose(fest ? e.biz.festival : ball ? ball : v.name + 'で演奏', S.songs.slice().reverse().map(s => { const f = s.fresh[vid] ?? 1; return { v: s.id, label: `『${s.title}』${s.master ? '★' : ''}`, note: `${e.genres[s.genre].name}・${G.THEMES[s.theme]}　新鮮さ${f > .8 ? '◎' : f > .5 ? '○' : f > .3 ? '△' : '×'}　` + Object.entries(s.r).map(([k, x]) => G.RATE[k][0] + x).join(' ') }; }), { size: '', html: `<p class="mute">${ball ? '踊りの輪にあわせて弾く。舞曲がよく映え、名声も大きい。' : v.note}　（1コマ・体力18）</p>` }); if (!id) return; const song = S.songs.find(s => s.id === id);
    let inst = S.equip; if (S.inst.length > 1) { inst = await U.choose('どの楽器で弾く？', S.inst.map(i => ({ v: i, label: e.insts[i].name + (e.insts[i].type === e.insts[song.inst].type ? '　曲に合う' : ''), note: `${e.instTypes[e.insts[i].type]}・質${e.insts[i].q}・熟練Lv${G.mastLv(e.insts[i].type)}${e.instTrait[e.insts[i].type].v[vid] ? `　この場所で${e.instTrait[e.insts[i].type].v[vid] > 0 ? '＋' : ''}${e.instTrait[e.insts[i].type].v[vid]}%` : ''}`, img: G.pix.instIcon(e.insts[i].type, 36, e.insts[i].q) })), { size: '', cols: S.inst.length > 4 ? 'cols2' : '' }); if (!inst) return; }
    S.used['show' + vid] = 1;
    await passTime(async () => {
      const cx = st.x + st.w / 2, cy = st.y + st.d / 2; W.me.path = [[cx, cy]]; W.drive = true; let g = 0; while (W.me.path.length && g++ < 40) await G.wait(50); W.drive = false; W.me.x = cx; W.me.y = cy; W.me.face = [1, 1]; W.me.inst = e.insts[inst].type; W.me.pose = 'play';
      const res0 = { aud: Math.round(v.cap * Math.min(1, v.base + G.famePow() / v.fame + song.spread / 400)) * (ball ? 1.4 : 1) }, seats = W.okTiles.filter(t => Math.hypot(t[0] - cx, t[1] - cy) > 1.7 && Math.hypot(t[0] - cx, t[1] - cy) < 7 && t[0] + t[1] > cx + cy - 2.2 && !(t[0] > st.x - .2 && t[0] < st.x + st.w + .2 && t[1] > st.y - .2 && t[1] < st.y + st.d + .2)).sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy)), n = Math.min(18, Math.ceil(res0.aud * .7) + 1, seats.length), chosen = G.shuffle(seats.slice(0, n * 2)).slice(0, n), aud = []; let heat = 30;
      const pool = W.actors.filter(a => a !== W.me && !a.hen && !a.guard && a.npc !== 'king' && a.npc !== 'marta'); chosen.forEach(t => { let a = pool.shift(); if (!a) { const en = W.p.kind === 'town' ? G.pick(W.okTiles) : [W.p.door[0] + .5, W.p.door[1] - .5]; a = { x: en[0], y: en[1], look: W.randomLook(W.p.rich), crowd: true, face: [1, 1], path: [], wt: 9 }; W.actors.push(a); } a.audience = true; a.bark = null; a.path = W.path(a.x, a.y, t[0], t[1]); a.sp = 3.2; aud.push(a); });
      const spec = { ...G.songSpec(song), inst: e.insts[inst].type }; if (ball) aud.forEach((a, i) => { a.pose = 'dance'; a.still = true; a.dance = i; }); W.dancing = ball ? { x: cx, y: cy } : null; W.camOff = 34;
      const react = (q) => { heat = G.clamp(heat + (q === 2 ? 3 : q ? 1.5 : -5), 0, 100); U.popAt(W.me, q ? G.pick(['♪', '♫']) : '…', q === 2 ? '#ffe27a' : '#fff3c0'); for (const a of aud) if (!a.path.length && Math.random() < heat / 420) { U.popAt(a, heat > 55 ? G.pick(['♥', '！', '♪']) : G.pick(['♪', '…']), heat > 55 ? '#ff9aa8' : '#fff'); if (heat > 50 && !a.pose) a.hop = .5; } };
      const rr = await G.rhythm.play(ball ? 'wheel' : 'lanes', spec, { onHit: react, onMiss: () => react(0) });
      if (rr.auto && !G.fast) { const w = U.el('panel show', `<div class="ttl">♪『${G.esc(song.title)}』</div><div class="mute">${G.esc(S.name)}・${e.insts[inst].name}</div><div class="prog"><i></i></div><small>クリックかスペースで早送り</small>`); let skip = false; w.style.cursor = 'pointer'; const rm = U.push(w, ev => { if (['Space', 'Enter'].includes(ev.code) && !ev.repeat) skip = true; }); w.onclick = () => skip = true; const so = G.audio.play(spec, { vol: 1.1, tag: 'show' }), dur = Math.min(16, so.dur) * 1000, t0 = Date.now(); let el = 0; while (el < dur && !skip) { el = Date.now() - t0; w.querySelector('.prog i').style.width = Math.min(100, el / dur * 100) + '%'; react(1); await G.wait(460); } rm(); }
      const res = G.perform(vid, song, inst, rr.mult, ball ? 1 : 0); W.camOff = 0; W.dancing = null;
      G.audio.stop(.8); aud.forEach(a => { a.pose = null; a.still = false; a.dance = undefined; }); W.me.pose = 'up'; const tr = e.tiers[res.tier]; if (res.tier > 0) G.audio.sfx('clap'); aud.forEach(a => { if (Math.random() < res.ap / 90) { a.hop = 1.2; U.popAt(a, G.pick(['♥', '★', '！']), '#ffd070'); } }); await G.wait(900); W.me.pose = null;
      G.audio.sfx('coin'); await U.window(tr[0], b => { b.innerHTML = `<p>${tr[1]}</p><div class="kv">${rr.acc !== null ? `<span>腕前</span><span class="mute">見事${rr.p}　良い${rr.g}　失敗${rr.m}　最大${rr.max}連</span><b>${G.rhythm.rank(rr.acc)}</b>` : ''}<span>響き</span><span class="bar" style="width:100%"><i style="width:${Math.min(100, res.ap)}%;background:var(--gold)"></i></span><b>${Math.round(res.ap)}</b><span>聴いた人</span><span></span><span>${res.aud}人</span><span>受け取った銀貨</span><span></span><span>＋${res.money}</span><span>名声</span><span></span><span>＋${res.fame.toFixed(1)}</span><span>新しい${e.ui.fans}</span><span></span><span>＋${res.fans}人</span></div>${rr.best && rr.acc ? '<p style="color:var(--acc)">これまでで最高の腕前！</p>' : ''}${G.icond(inst) < 40 ? '<p class="mute">楽器が傷んできた。工房で手入れしよう。</p>' : ''}${res.fresh < .6 ? '<p class="mute">この場所では、少し聴き飽きられているようだ。</p>' : ''}${upText(res.up) ? `<p style="color:var(--acc)">${upText(res.up)}</p>` : ''}`; }, { size: 'small' }); if (vid === 'manor') S.qf.manor = 1; if (fest) await Q.festival(song, res.ap); Q.tut('show');
    }); G.audio.bgm(W.p.bgm);
  };

  // ---- 手帳 ----
  Q.notebook = async (tab = 'self') => {
    const S = G.S, e = E(); await U.window(e.ui.notebook, (b, close) => {
      const tabs = U.el('tabs'), bd = U.el(''); b.append(tabs, bd); const T = { self: e.ui.self, songs: e.ui.songs, ideas: e.ui.ideas, insts: e.ui.insts, people: e.ui.people };
      const show = t => {
        [...tabs.children].forEach(k => k.classList.toggle('main', k.dataset.t === t)); bd.innerHTML = '';
        if (t === 'self') { bd.innerHTML = `<div class="make"><div class="pv"></div><div><div class="big">${G.esc(S.name)}</div><p class="mute">${e.origins[S.origin].name}・${G.FAME[G.fameRank()].name}${S.title ? '・' + e.titles[S.title].name : ''}</p><div class="kv">${Object.entries(G.ABIL).map(([k, n]) => `<span title="${G.ABIL_NOTE[k]}">${n}</span><span class="bar" style="width:100%"><i style="width:${S.ab[k]}%;background:var(--gold)"></i></span><b>${Math.floor(S.ab[k])}</b>`).join('')}</div><p class="mute">名声 ${Math.round(S.fame)}　${e.ui.fans} ${S.fans}人　作った曲 ${S.songs.length}　演奏 ${S.stat.shows}回　稼いだ額 ${G.money(S.stat.earned)}</p></div></div>`; const tn = G.titleNext(); if (tn && G.fameRank() >= 1) bd.append(U.el('card', `次の爵位：<b style="color:var(--acc);font-weight:400">${tn.t.name}</b><br>` + tn.need.map(([n, v, g]) => `<span class="tag ${v >= g ? 'm' : ''}">${n} ${v}/${g}</span>`).join(' '))); bd.querySelector('.pv').append(big(S.look, 5)); }
        if (t === 'songs') { const L = U.el('list'); if (!S.songs.length) L.innerHTML = '<p>まだ曲がない。家の机で書きはじめよう。</p>'; S.songs.slice().reverse().forEach(s => { const c = U.el('card', `<div style="display:flex;justify-content:space-between;gap:8px"><span>『${G.esc(s.title)}』 ${s.master ? '<span class="tag m">傑作</span>' : ''}</span><small>${s.y}年${s.m}月</small></div><small>${e.genres[s.genre].name}・${G.THEMES[s.theme]}・${e.insts[s.inst].name}　演奏${s.plays}回　広まり${Math.round(s.spread)}${s.ch < (e.chapter ? e.chapter.no : 0) ? '　<span class="tag">前の時代の曲</span>' : ''}${s.tale && s.tale.length && e.tales ? '　筋：' + s.tale.filter(t => e.tales[t]).map(t => e.tales[t].name).join('→') : ''}${s.scale && e.scales ? '　響き：' + e.scales[s.scale].name : ''}${S.discs && S.discs.find(d => d.id === s.id) ? '　円盤' + S.discs.find(d => d.id === s.id).sold.toLocaleString() + '枚' : ''}${s.folk && e.folk ? '　民謡：' + e.folk[s.folk].name : ''}</small>${U.rates(s.r)}`); const p = U.el('', '♪ 聴く', 'button'); p.onclick = () => G.audio.play(G.songSpec(s), { vol: .9 }); c.append(p); L.append(c); }); bd.append(L); }
        if (t === 'ideas') bd.innerHTML = `<p class="mute">町で拾った着想。曲を書くとき、1回にひとつ込められる（${S.ideas.length}/8）</p><div class="list cols2">${S.ideas.map(i => { const d = e.ideas[i]; return `<div class="card">${d.name} <span class="tag">${G.THEMES[d.theme]}</span><br><small>${d.note}<br>${Object.entries(d.b).map(([k, v]) => G.RATE[k] + '＋' + v).join('　')}</small></div>`; }).join('') || '<p>まだない。人と話し、町を眺めてみよう。</p>'}</div>`;
        if (t === 'insts') Q.instTab(bd, () => show('insts'));
        if (t === 'people') { const L = U.el('list cols2'); Object.entries({ ...e.people, ...e.suitors }).forEach(([id, c]) => { if (!(id in S.aff)) return; const k = U.el('card', `<div style="display:flex;gap:10px"><span class="f"></span><span>${c.name}<small style="display:block">${c.role}・${S.spouse === id ? '伴侶' : G.affName(id)}</small><span style="color:#d0506a">${'♥'.repeat(Math.min(10, Math.ceil(S.aff[id] / 3)))}</span></span></div>`); k.querySelector('.f').append(G.pix.portrait(c.look, 48)); L.append(k); }); bd.append(L.children.length ? L : U.el('', 'まだ誰とも知り合っていない。')); if (S.memo && S.memo.length) { bd.append(U.el('sect', '思い出の人々')); const M = U.el('list cols2'); S.memo.forEach(m => { const k = U.el('card', `<div style="display:flex;gap:10px"><span class="f"></span><span>${m.name}<small style="display:block">${m.role}・${m.city} ${m.year}年</small><small>「${m.last}」</small></span></div>`); k.querySelector('.f').append(G.pix.portrait(m.look, 48)); M.append(k); }); bd.append(M); } }
      };
      for (const t in T) { const k = U.el('', T[t], 'button'); k.dataset.t = t; k.onclick = () => show(t); tabs.append(k); } show(tab);
    }); if (G.audio.cur && !G.audio.cur.tag.startsWith('bgm')) G.audio.bgm(W.p.bgm);
  };
  const big = Q.big = (look, z) => { const s = G.pix.person(look, 'f', 0), c = G.pix.mk(28 * z, 38 * z), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(s.c, 0, 0, c.width, c.height); return c; };

  // 町のざわめき
  let bt = 2; Q.tick = dt => {
    Q.questTick && Q.questTick(dt);
    if (!W.p || W.paused || !U.playing) return; if ((bt -= dt) > 0) return; bt = G.rand(2.2, 4.5); const r = G.fameRank();
    const near = W.actors.filter(a => a.crowd && !a.bark && Math.hypot(a.x - W.me.x, a.y - W.me.y) < (r >= 1 ? 5 : 4)); if (!near.length) return; const a = G.pick(near); a.bark = bark(false); a.barkT = 3.2;
    if (r >= 2 && W.p.kind === 'town' && Math.random() < .6) { a.hop = .7; a.path = W.path(a.x, a.y, W.me.x + G.rand(-1.2, 1.2), W.me.y + G.rand(-1.2, 1.2)).slice(0, 8); a.sp = 2.4; a.wt = 4; }
  };
  Object.assign(Q, { ACT, passTime, showUps, need, gotIdea, upText, afterEvents });
})();
