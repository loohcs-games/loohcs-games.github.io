// 楽器の店・収集・熟練の画面
(() => {
  const U = G.ui, W = G.world, Q = G.game, A = Q.ACT, E = () => G.era();
  const venName = v => E().venues[v].name.replace(/「.*」/, ''), vtx = t => Object.entries(E().instTrait[t].v).map(([v, n]) => `${venName(v)}${n > 0 ? '＋' : ''}${n}%`).join('　'), btx = t => Object.entries(E().instTrait[t].b).map(([k]) => `<span style="color:${G.RATE_COL[k]}">${G.RATE[k]}↑</span>`).join(' ');
  const stars = q => '★'.repeat(Math.max(1, Math.round(q / 3)));
  const mastBar = t => { const x = G.S.imast[t] || 0, l = G.lvOf(x), a = 2 * (l - 1) ** 2, b = 2 * l ** 2; return `<span class="bar f"><i style="width:${G.clamp((x - a) / (b - a) * 100, 2, 100)}%"></i></span>`; };
  const genreHint = t => { const e = E(); return Object.entries(e.genres).filter(([, g]) => g.needInst && g.needInst.includes(t)).map(([id, g]) => G.genreOpen(id) ? '' : `<span class="tag m">新ジャンルの鍵</span>`).join(''); };
  A.shop = async a => {
    const S = G.S, e = E(), where = (a && a.shop) || 'workshop', all = Object.entries(e.insts).filter(([, d]) => d.price && (!G.partOk || G.partOk(d)) && (d.src || 'workshop') === where); if (where === 'workshop' && (S.aff.otto || 0) >= 25) all.push(['luteo', { ...e.insts.luteo, price: 480 }]);
    const fams = Object.entries(e.instFam).filter(([, f]) => all.some(([, d]) => f[1].includes(d.type))); if (!fams.length) return U.say(null, '今は品切れのようだ。'); let fam = (fams.find(([, f]) => all.some(([, d]) => f[1].includes(d.type) && G.fameRank() >= (d.rank || 0))) || fams[0])[0];
    await U.window(e.shops[where], b => {
      const draw = () => {
        b.innerHTML = `<div class="row" style="justify-content:space-between;align-items:center"><div class="tabs" style="margin:0"></div><span>所持 <b class="num">${Math.round(S.money).toLocaleString()}</b> ${e.coin}</span></div>`; const tb = b.querySelector('.tabs'); if (fams.length > 1) fams.forEach(([k, f]) => { const t = U.el(k === fam ? 'main' : '', f[0], 'button'); t.onclick = () => { fam = k; draw(); }; tb.append(t); }); else tb.append(U.el('mute', fams[0][1][0]));
        const G2 = U.el('igrid'); b.append(G2); all.filter(([, d]) => e.instFam[fam][1].includes(d.type)).forEach(([id, d]) => {
          const own = S.inst.includes(id), lock = G.fameRank() < (d.rank || 0), p = G.price(d.price), c = U.el('icard' + (own ? ' own' : '') + (lock ? ' lock' : '')), L = U.el('il'); L.append(G.pix.instIcon(d.type, 66, d.q)); c.append(L, U.el('ir', `<div class="big">${d.name}${S.equip === id ? ' <span class="tag m">使用中</span>' : ''}</div><div><span class="tag">${e.instTypes[d.type]}</span><span class="stq">${stars(d.q)}</span> ${btx(d.type)} ${genreHint(d.type)}</div><small>${d.note}<br>${vtx(d.type)}</small>`));
          const f = U.el('if'), t = U.el('', '♪ 試す', 'button'), k = U.el(own ? '' : 'main', lock ? `「${G.FAME[d.rank].name}」から` : own ? S.equip === id ? '手にしている' : 'これを使う' : G.money(p) + 'で買う', 'button'); t.onclick = () => G.audio.play({ seed: G.hash(id), theme: 'nature', style: e.genres[e.baseGenre] ? 'gallant' : ['bells', 'organ', 'harp'].includes(d.type) ? 'sacred' : ['shawm', 'bagpipe', 'pipe', 'hurdy'].includes(d.type) ? 'dance' : 'court', meter: ['shawm', 'bagpipe', 'pipe', 'hurdy'].includes(d.type) ? 3 : 4, bpm: 100, inst: d.type, quality: 60 }, { vol: .85, tag: 'try' });
          k.disabled = lock || (own ? S.equip === id : S.money < p); k.onclick = () => { if (own) S.equip = id; else { G.pay(p); const n0 = G.instTypesOwned().length; G.giveInst(id); S.equip = id; G.audio.sfx('rank'); U.toast(`${d.name}を手に入れた！`); if (G.instTypesOwned().length > n0) U.toast(`新しい種類の楽器：${e.instTypes[d.type]}`); sets(); } draw(); }; f.append(t, k); c.append(f); G2.append(c);
        });
      }; const had = G.instSetsDone().map(s => s.id), sets = () => { for (const s of G.instSetsDone()) if (!had.includes(s.id)) { had.push(s.id); G.audio.sfx('clap'); U.toast(`楽器の組「${s.name}」がそろった！`); } }; draw();
    }, { size: 'wide', buttons: [['店を見てまわる', null]] }); G.audio.bgm(W.p.bgm); Q.refreshQuest();
  };
  const fxT = fx => Object.entries(fx).map(([k, n]) => `${{ quality: '制作の質', sleep: '眠り' }[k] || G.ABIL[k]}＋${n}`).join('　');
  // 手帳の「楽器」
  Q.instTab = (bd, again) => {
    const S = G.S, e = E(), own = G.instTypesOwned(); bd.append(U.el('mute', `集めた楽器 ${S.inst.length}/${Object.keys(e.insts).length}　種類 ${own.length}/${Object.keys(e.instTypes).length}　　選ぶと手に取る。同じ種類を弾くほど熟練が上がる`));
    const sr = U.el('row wrap'); e.instSets.forEach(s => { const ok = s.need.every(n => own.includes(n)); sr.append(U.el('', `<span class="tag ${ok ? 'm' : ''}" title="${s.need.map(n => e.instTypes[n]).join('・')}">${ok ? '★ ' : ''}${s.name}${s.need.length > 6 ? '' : `（${s.need.map(n => own.includes(n) ? e.instTypes[n] : '？').join('・')}）`}${ok ? ' ' + fxT(s.fx) : ''}</span>`)); }); bd.append(sr);
    for (const [, [n, types]] of Object.entries(e.instFam)) { bd.append(U.el('sect', n)); for (const t of types) { const L = Object.entries(e.insts).filter(([, d]) => d.type === t).sort((a, b) => a[1].q - b[1].q), box = U.el('itype'), hd = U.el('ih', `<b>${e.instTypes[t]}</b><small>熟練 Lv${G.mastLv(t)}</small>${mastBar(t)}<small>${e.instTrait[t].note}　${btx(t)}<br>${vtx(t)}</small>`); box.append(hd); const g = U.el('ilist'); L.forEach(([id, d]) => { const o = S.inst.includes(id), k = U.el(S.equip === id ? 'on' : '', '', 'button'); if (o) { k.append(G.pix.instIcon(t, 44, d.q)); k.append(U.el('', d.name, 'small')); k.title = `${d.note}\n質${d.q}　傷み${100 - Math.round(G.icond(id))}%`; k.onclick = () => { S.equip = id; G.audio.sfx('ok'); again(); }; } else { k.append(U.el('q', '？')); k.append(U.el('', d.got || (d.rare ? '旅の商人ヤコポの珍品' : e.shops[d.src || 'workshop']), 'small')); k.disabled = true; } g.append(k); }); box.append(g); bd.append(box); } }
  };
  Q.mastTick = () => { const S = G.S; if (!S || !S.mastUp || !S.mastUp.length || W.paused) return; for (const [t, l] of S.mastUp.splice(0)) U.toast(`${E().instTypes[t]}の熟練がLv${l}になった`); };
})();
