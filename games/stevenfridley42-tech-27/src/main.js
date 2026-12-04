// 起動・題名・人物作り・入力
(() => {
  const U = G.ui, W = G.world, $ = s => document.querySelector(s);
  W.init($('#cv'));
  const demo = () => { G.newGame({ era: 'medieval', name: '', origin: 'bard', look: { hair: '#6b4a2f', top: '#3f6a8a' } }); G.S.month = 5; G.S.slot = 1; W.load('plaza', [13, 14]); W.titleCam = true; };
  const title = G.title = async () => {
    U.playing = false; U.hud(); U.prompt(); U.guide(null); demo(); G.audio.bgm('title'); const v = U.el('title', '<h1>音楽家人生</h1><p>名もない日々も、喝采の夜も。</p>'); let pop;
    const add = (t, f, c) => { const b = U.el(c || '', t, 'button'); b.onclick = () => { G.audio.init(); G.audio.sfx('ok'); f(); }; v.append(b); return b; };
    add('新しい人生をはじめる', async () => { pop(); await pickEra(); }, 'main'); const saves = ['auto', 1, 2, 3].map(i => [i, G.load(i)]).filter(x => x[1]);
    if (saves.length) add('つづきから', async () => { const k = await U.choose('つづきから', saves.map(([i, d]) => ({ v: i, label: i === 'auto' ? '自動の記録' : `記録 ${i}`, note: `${G.ERAS[d.era].name}${G.ERAS[d.era].chapter ? '・' + G.ERAS[d.era].chapter.name : ''}　${d.name}　${d.year}年${d.month}月　${G.rankName(d)}` }))); if (k) { pop(); start(G.load(k)); } });
    if (G.legacy.bios().length) add('歴代の音楽家の記念館', () => { pop(); G.kinen.enter(); }); let i = 0; const bs = () => [...v.querySelectorAll('button')]; pop = U.push(v, e => { if (/Arrow|KeyW|KeyS/.test(e.code)) { i = (i + (/Up|KeyW/.test(e.code) ? -1 : 1) + bs().length) % bs().length; bs().forEach((b, j) => b.classList.toggle('on', j === i)); } if (['Enter', 'Space'].includes(e.code) && !e.repeat) bs()[i].click(); });
  };
  const pickEra = async () => {
    const list = [['medieval', '中世', G.ERAS.medieval.tag, '1380年、城下町。王と貴族に仕える楽師として生きる。'], ['classic', '近代', '芸術・交流・個性・批評', '第1章 古典派――1781年、ウィーン。歳をとらない音楽家が、時代を旅する。'], ['modern', '現代', '知名度・ファン・配信・ライブ', '1996年、東京。CDの時代から配信の時代へ。ライブハウスからドームを目指す。']];
    const k = await U.window('生きる時代を選ぶ', (b, close) => { const d = U.el('era'); list.forEach(([id, n, t, x]) => { const c = U.el('', `<b>${n}</b><small>${t}</small><span>${x}</span>`, 'button'); c.disabled = !G.ERAS[id]; c.onclick = () => close(id); d.append(c); }); b.append(d); }, { buttons: [['戻る', null]] }); if (!k) return title(); return make(k);
  };
  const make = async era => {
    const e = G.ERAS[era], look = { skin: '#eec6a0', hair: '#6b4a2f', style: 'short', top: '#3f6a8a', dress: false, hat: null, ...(e.startLook || {}) }; if (e.fits) look.fit = 'frock', look.vest = '#d8c8a8'; let org = 'bard', inp;
    const o = await U.window('どんな音楽家？', b => {
      b.innerHTML = '<div class="make"><div class="pv"></div><div class="r"></div></div>'; const pv = b.querySelector('.pv'), r = b.querySelector('.r'); const draw = () => { if (e.fits) { look.fit = look.dress ? e.fits.f || 'gown' : e.fits.m || 'frock'; } pv.innerHTML = ''; pv.append(G.game.big(look, 5)); }; inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 10; inp.placeholder = '名前'; inp.value = G.pick(['アルノー', 'リュカ', 'エリン', 'ノエル', 'ミラ', 'テオ']); r.append(U.el('f', '名前', 'label'), inp);
      const sw = (lab, key, vals, text) => { r.append(U.el('f', lab, 'label')); const d = U.el('sw' + (text ? ' t' : '')); vals.forEach(([v, t]) => { const k = U.el('', text ? t : '', 'button'); if (!text) k.style.background = v; const on = () => [...d.children].forEach((c, i) => c.classList.toggle('on', vals[i][0] === look[key])); k.onclick = () => { look[key] = v; on(); draw(); }; d.append(k); setTimeout(on); }); r.append(d); };
      sw('髪型', 'style', e.makeStyles || [['short', '短め'], ['messy', 'くせ毛'], ['long', '長い'], ['braid', '編み髪'], ['bun', 'まとめ髪']], 1); sw('髪の色', 'hair', ['#2e2620', '#6b4a2f', '#a8642f', '#d9a646', '#c25a2e', '#b8b2a8'].map(x => [x])); sw('肌の色', 'skin', ['#f6dcc0', '#eec6a0', '#d8a47a', '#b07a52', '#8a5a3c'].map(x => [x])); sw('服の色', 'top', ['#3f6a8a', '#a8443a', '#4f7a45', '#8a6a1f', '#6a4a8a', '#5a5a5a'].map(x => [x])); sw('服', 'dress', e.makeDress || [[false, '上着と脚衣'], [true, '長衣']], 1); sw('かぶりもの', 'hat', e.makeHats || [[null, 'なし'], ['cap', '帽子'], ['feather', '羽根帽子'], ['hood', '頭巾']], 1);
      r.append(U.el('f', '生まれ', 'label')); const d = U.el('list cols2'); Object.entries(e.origins).forEach(([id, x]) => { const k = U.el(id === org ? 'on' : '', `${x.name}<small>${x.note}</small>`, 'button'); k.onclick = () => { org = id; [...d.children].forEach(c => c.classList.remove('on')); k.classList.add('on'); }; d.append(k); }); r.append(d); draw();
    }, { size: 'wide', noesc: true, buttons: [['戻る', null], ['この人生をはじめる', () => ({ name: inp.value.trim() || '名無しの楽師' }), 'main']] }); if (!o) return pickEra();
    G.newGame({ era, name: o.name, look, origin: org }); await U.fade(); for (const t of e.opening) await U.fade(t, 2100); await start(G.S, true);
  };
  const start = async (S, fresh) => { G.S = S; G.upgrade(S); G.lookNow(); U.lexOn(); document.body.className = 'era-' + S.era; U.playing = true; await U.fade(); await G.game.enter(S.place || 'home', null, true); G.legacy.watch(); G.legacy.achCheck(); G.game.refreshQuest(); await U.unfade(); if (fresh) { S.seenPlace.home = 1; await U.say({ look: S.look, name: S.name }, G.era().startSay ? G.era().startSay.concat(['…矢印キーかクリックで歩ける。近づいてスペースで調べられる。', '外へ出るときは、手前の敷物を踏めばいい。']) : ['ここが、わたしの家。', '曲を書き、町で披露し、楽譜を写して王国じゅうに広める。それがわたしの仕事。', '何をすればいいか迷ったら、上に出ている「次の目標」の「行く」を押せばいい。', '…矢印キーかクリックで歩ける。近づいてスペースで調べられる。', '外へ出るときは、手前の敷物を踏めばいい。']); G.save('auto'); await G.game.info('home'); } };
  G.start = start;

  const K = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
  addEventListener('keydown', e => {
    if (e.isComposing) return; G.audio.init(); if (U.key(e)) { W.keys = {}; return; } if (!U.playing) return; if (K[e.code]) { W.keys[K[e.code]] = true; e.preventDefault(); }
    if (['Space', 'Enter'].includes(e.code) && !e.repeat) { e.preventDefault(); if (W.near && !W.paused) W.onUse(W.near); } if (W.paused) return; if (G.kinen && G.kinen.on) { if (e.code === 'Escape') { e.preventDefault(); G.kinen.exit(); } return; } const f = { KeyE: 'notebook', KeyM: 'map', KeyT: 'mail', KeyR: 'skills', KeyG: 'family', KeyH: 'house', KeyC: 'chart', KeyQ: 'questLog', KeyL: 'life', Escape: 'menu' }[e.code]; if (f) { e.preventDefault(); return G.game[f](); } const d = /^Digit([1-9])$/.exec(e.code); if (d && U.chips && U.chips[d[1] - 1]) U.chips[d[1] - 1]();
  });
  addEventListener('keyup', e => { if (K[e.code]) W.keys[K[e.code]] = false; }); addEventListener('blur', () => W.keys = {});
  $('#cv').addEventListener('mousemove', e => { if (W.edit) { W.edit.move(e.clientX, e.clientY); U.tip(); return; } W.hover = U.playing && !W.paused ? W.hit(e.clientX, e.clientY) : null; $('#cv').style.cursor = W.hover ? 'pointer' : ''; U.tip(e.clientX, e.clientY, W.hover && W.hover.label); }); $('#cv').addEventListener('mouseleave', () => { W.hover = null; U.tip(); });
  $('#bl').append(G.pix.icon16('save', 1.6), '記録'); $('#br').append(G.pix.icon16('menu', 1.6), 'メニュー'); $('#bl').onclick = e => { e.currentTarget.blur(); if (!W.paused) G.game.quickSave(); }; $('#br').onclick = e => { e.currentTarget.blur(); if (!W.paused) G.game.menu(); };
  $('#cv').addEventListener('mousedown', e => { G.audio.init(); if (U.playing) W.click(e.clientX, e.clientY); }); addEventListener('pointerdown', () => { const first = !G.audio.master; G.audio.init(); if (first && G.audio.want) G.audio.bgm(G.audio.want); else if (first && U.playing) G.audio.bgm(W.p.bgm); });
  G.frame = dt => { W.step(dt); if (!U.playing && W.me) { W.me.x = 13 + Math.sin(W.t * .12) * 3; W.me.y = 11 + Math.cos(W.t * .09) * 2; W.actors = W.actors.filter(a => a !== W.me); } W.draw(); G.game.tick(dt); U.hud(); U.prompt(); U.barks(); if (!W.paused) U.dock(); else U.tip(); };
  let last = performance.now(); const loop = t => { const dt = Math.min(.05, (t - last) / 1000); last = t; try { G.frame(dt); } catch (e) { console.error(e); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  title();
})();
