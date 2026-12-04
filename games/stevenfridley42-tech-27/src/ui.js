// 画面の部品
(() => {
  const $ = s => document.querySelector(s), U = G.ui = { depth: 0, layers: [] };
  const el = U.el = (cls, html = '', tag = 'div') => { const d = document.createElement(tag); if (cls) d.className = cls; d.innerHTML = html; return d; };
  const sync = () => { G.world.paused = U.depth > 0 || !!U.locked; document.body.classList.toggle('busy', G.world.paused); };
  U.lock = v => { U.locked = v; sync(); };
  // 重なる窓の管理（いちばん上だけが鍵盤操作を受ける）
  U.push = (node, onKey) => { const l = { node, onKey }; U.layers.push(l); U.depth++; $('#stack').append(node); sync(); return () => { const i = U.layers.indexOf(l); if (i < 0) return; U.layers.splice(i, 1); U.depth--; node.remove(); sync(); }; };
  U.key = e => { const l = U.layers[U.layers.length - 1]; if (!l) return false; if (l.onKey) l.onKey(e); return true; };
  const nav = (btns, cancel) => {
    let i = -1; const set = n => { const a = btns().filter(b => !b.disabled); if (!a.length) return; i = (n + a.length) % a.length; btns().forEach(b => b.classList.remove('on')); a[i].classList.add('on'); a[i].scrollIntoView({ block: 'nearest' }); G.audio.sfx('move'); };
    return e => {
      if (e.target.tagName === 'INPUT') { return; }
      const a = btns().filter(b => !b.disabled);
      if (['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(e.code)) { set(i + 1); e.preventDefault(); } else if (['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(e.code)) { set(i < 0 ? a.length - 1 : i - 1); e.preventDefault(); }
      else if (['Enter', 'Space'].includes(e.code)) { e.preventDefault(); if (!e.repeat) { if (i >= 0 && a[i]) a[i].click(); else set(0); } }
      else if (e.code === 'Escape' && cancel) { e.preventDefault(); cancel(); }
    };
  };
  // 時代ごとの言葉の置きかえ（画面に出る文だけ）
  const lexOf = () => (U.playing && G.S && G.ERAS[G.S.era].lex) || null; G.lx = t => { const L = lexOf(); if (!L || !t) return t; t = String(t); for (const [a, b] of L) if (!b.includes(a) && t.includes(a)) t = t.split(a).join(b); return t; };
  let mo; U.lexOn = () => { if (mo || typeof MutationObserver === 'undefined') return; const fix = n => { if (!lexOf()) return; if (n.nodeType === 3) { const v = G.lx(n.data); if (v !== n.data) n.data = v; } else if (n.nodeType === 1 && n.tagName !== 'SCRIPT') { if (n.title) { const v = G.lx(n.title); if (v !== n.title) n.title = v; } for (const c of n.childNodes) fix(c); } }; mo = new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') fix(m.target); else m.addedNodes.forEach(fix); } }); mo.observe(document.body, { childList: true, subtree: true, characterData: true }); };
  U.toast = t => { const d = el('toast', G.esc(t)); $('#toasts').append(d); setTimeout(() => d.remove(), 3800); };
  U.fade = async (text, ms = 500) => { const f = $('#fade'); f.textContent = text || ''; f.classList.add('on'); await G.wait(330); if (text && !G.fast) await new Promise(r => { const go = () => { clearTimeout(t); removeEventListener('pointerdown', go, true); removeEventListener('keydown', go, true); r(); }, t = setTimeout(go, ms); addEventListener('pointerdown', go, true); addEventListener('keydown', go, true); }); };
  U.unfade = async () => { $('#fade').classList.remove('on'); await G.wait(250); };
  // 会話
  U.say = (who, lines) => new Promise(done => {
    lines = [].concat(lines).map(G.lx); let i = 0, n = 0, iv; const w = el('panel say'); if (who && who.look) { const f = el('face'); f.append(G.pix.portrait(who.look)); w.append(f); }
    const b = el('', `${who && who.name ? `<div class="nm">${G.esc(who.name)}${who.sub ? `<small>${G.esc(who.sub)}</small>` : ''}</div>` : ''}<div class="tx"></div><span class="more">▼</span>`); b.style.flex = 1; w.append(b); const tx = b.querySelector('.tx');
    const show = () => { n = 0; clearInterval(iv); const s = lines[i]; if (G.fast) { tx.textContent = s; n = s.length; return; } iv = setInterval(() => { tx.textContent = s.slice(0, ++n); if (n >= s.length) clearInterval(iv); }, G.textMs ?? 24); }; if (G.textMs === 0) { tx.textContent = lines[i]; n = lines[i].length; }
    const next = () => { if (n < lines[i].length) { clearInterval(iv); n = lines[i].length; tx.textContent = lines[i]; return; } if (++i >= lines.length) { clearInterval(iv); pop(); done(); } else { G.audio.sfx('move'); show(); } };
    const v = el(''); v.style.cssText = 'position:fixed;inset:0;cursor:pointer'; v.append(w); v.onclick = next;
    const pop = U.push(v, e => { if (['Enter', 'Space', 'Escape'].includes(e.code) && !e.repeat) { e.preventDefault(); next(); } }); show();
  });
  // 選ぶ。opts: [{v,label,note,off}]
  U.choose = (title, opts, o = {}) => new Promise(done => {
    const v = el('veil'), w = el('panel win ' + (o.size || 'small')), L = el('list ' + (o.cols || ''));
    w.append(el('', `<span>${G.esc(title)}</span>${o.right ? `<small>${o.right}</small>` : ''}`, 'h2')); const bd = el('body'); if (o.html) bd.append(el('bh', o.html)); bd.append(L); w.append(bd); v.append(w);
    const end = x => { pop(); G.audio.sfx(x === null ? 'cancel' : 'ok'); done(x); };
    opts.forEach(p => { const b = el('', `${G.esc(p.label)}${p.note ? `<small>${G.esc(p.note)}</small>` : ''}`, 'button'); b.disabled = !!p.off; if (p.cls) b.classList.add(p.cls); if (p.icon || p.img) { b.classList.add('ic'); const t = U.el('', b.innerHTML, 'span'); b.innerHTML = ''; b.append(p.img || G.pix.icon16(p.icon, 2), t); } b.onclick = () => end(p.v); L.append(b); });
    if (o.cancel !== false) { const b = el('', G.esc(o.cancel || 'やめる'), 'button'); b.onclick = () => end(null); const f = el('foot'); f.append(b); w.append(f); v.addEventListener('mousedown', e => { if (e.target === v) end(null); }); }
    const pop = U.push(v, nav(() => [...w.querySelectorAll('button')], o.cancel === false ? null : () => end(null)));
  });
  // 自由な窓。build(body, close) で中身を作る
  U.window = (title, build, o = {}) => new Promise(done => {
    const v = el('veil'), w = el('panel win ' + (o.size || '')), b = el('body'), h = el('', `<span>${G.esc(title)}</span>`, 'h2'); w.append(h, b); v.append(w); const f = el('foot'); w.append(f);
    const close = x => { pop(); done(x); }; (o.buttons || [['閉じる', null]]).forEach(([t, val, c]) => { const k = el(c || '', G.esc(t), 'button'); k.onclick = () => { G.audio.sfx('ok'); close(typeof val === 'function' ? val() : val); }; f.append(k); });
    const pop = U.push(v, nav(() => [...w.querySelectorAll('button')], o.noesc ? null : () => close(null))); build(b, close);
  });
  U.rates = (r, max = 100) => Object.keys(G.RATE).map(k => `<div class="rate" data-k="${k}"><span>${G.RATE[k]}</span><span class="t"><i style="width:${Math.min(100, r[k] / max * 100)}%;background:${G.RATE_COL[k]}"></i></span><b>${Math.round(r[k])}</b></div>`).join('');
  // ふわっと浮く文字
  U.pop = (sx, sy, text, col = '#fff') => { const d = el('pop', G.esc(text)); d.style.left = sx + 'px'; d.style.top = sy + 'px'; d.style.color = col; $('#marks').append(d); setTimeout(() => d.remove(), 1150); };
  U.popAt = (a, text, col, z = 40) => { const [x, y] = G.world.toScreen(a.x, a.y, z); U.pop(x + G.rand(-26, 26), y, text, col); };
  // ふきだし
  const bubbles = new Map();
  U.barks = () => { for (const a of G.world.actors) if (a.bark) { let d = bubbles.get(a); if (!d) { d = el('bark'); $('#marks').append(d); bubbles.set(a, d); } if (d.textContent !== a.bark) d.textContent = a.bark; const [x, y] = G.world.toScreen(a.x, a.y, 38); d.style.left = x + 'px'; d.style.top = y + 'px'; } for (const [a, d] of bubbles) if (!a.bark || !G.world.actors.includes(a)) { d.remove(); bubbles.delete(a); } };
  // ---- 常に出ている画面 ----
  const sky = ['🌅', '☀', '🌙']; let hudKey = '', dockKey = '';
  const num = n => `<b class="num">${Math.round(n).toLocaleString('ja-JP')}</b>`;
  U.refresh = () => { hudKey = dockKey = ''; };
  U.hud = () => {
    const S = G.S, on = !!(S && U.playing); for (const i of ['#top', '#left', '#right', '#dock', '#bl', '#br']) $(i).hidden = !on; if (!on) { $('#proj').hidden = true; return; }
    const r = G.fameRank(), nx = G.FAME[r + 1], pr = nx ? (S.fame - G.FAME[r].at) / (nx.at - G.FAME[r].at) * 100 : 100, e = G.era(), un = S.mail.filter(m => !m.read).length, pj = S.proj;
    const key = [S.year, S.month, S.week, S.slot, S.money | 0, S.st | 0, S.fame | 0, S.fans, S.title, un, G.world.id, Object.values(S.ab).map(Math.floor).join('.'), S.rep && S.rep.total, Math.floor(S.sp), pj && pj.title + pj.phase].join(); if (key === hudKey) return; hudKey = key;
    $('#top').innerHTML = `<div class="date">${num(S.month)}<i>月</i><span class="wk">第${S.week}週</span><small>${S.year}年・${['春', '夏', '秋', '冬'][G.season()]}</small></div><div class="slots">${G.SLOTS.map((t, i) => `<span class="${i === S.slot ? 'on s' + i : i < S.slot ? 'past' : ''}">${t}</span>`).join('')}</div><div class="where">${G.esc(G.world.p ? G.world.p.name : '')} <button id="help">？</button></div><div class="cash">${e.cashFmt ? e.cashFmt(S.money, num) : `${num(S.money)}<i>${e.coin}</i>`}</div>`;
    $('#right').innerHTML = `<div class="st"><span>体力</span>${num(S.st)}<em class="bar"><i class="${S.st < 30 ? 'low' : ''}" style="width:${S.st}%"></i></em></div><div class="st"><span>名声</span>${num(S.fame)}<em class="bar f"><i style="width:${pr}%"></i></em><small>${G.FAME[r].name}</small></div><div class="st"><span>${e.ui.fans}</span>${num(S.fans)}</div>${S.title ? `<div class="st ttl"><span class="cr"></span>${e.titles[S.title].name}</div>` : ''}`; const hp = $('#help'); if (hp) hp.onclick = () => { hp.blur(); if (!G.world.paused) G.game.info(); }; const ab = el('st abs'); ab.innerHTML = Object.keys(G.ABIL).map(k => `<span>${G.ABIL[k]}</span><b>${Math.floor(S.ab[k])}</b>`).join(''); ab.title = '能力と才能を見る'; ab.onclick = () => { if (!G.world.paused) G.game.skills(); }; $('#right').append(ab); if (S.rep && S.rep.total) $('#right').append(el('st wk', `<span>先週の歌われ</span>${num(S.rep.total)}`)); const cr = $('#right .cr'); if (cr) cr.append(G.pix.icon16('crown', 1.2));
    const L = $('#left'); L.innerHTML = ''; [['book', '手帳', 'notebook', 'E'], ['mail', '手紙', 'mail', 'T', un], ['star', '能力', 'skills', 'R', Object.keys(G.SKILLS).filter(G.skillOk).length], ['map', '番付', 'chart', 'C'], ['crown', '人生', 'life', 'L', G.legacy.ready(S.goal) ? '！' : (S.goalAsked && !S.goal && S.goalsDone.length < Object.keys(e.goals).length) ? '？' : 0], ['heart', '家族', 'family', 'G'], ['sofa', '住まい', 'house', 'H']].forEach(([ic, t, f, k, bd]) => { const b = el('', `<span>${t}</span>${bd ? `<em>${bd}</em>` : ''}`, 'button'); b.title = `${t}（${k}）`; b.prepend(G.pix.icon16(ic, 2)); b.onclick = () => { b.blur(); if (!G.world.paused) G.game[f](); }; L.append(b); });
    $('#proj').hidden = !pj; if (pj) $('#proj').innerHTML = `<div class="pt"><span>書きかけ『${G.esc(pj.title)}』</span><em class="bar f"><i style="width:${pj.phase / 3 * 100}%"></i></em><small>${G.PHASES[pj.phase] || ''}まち ${pj.phase}/3</small></div><div class="pr">${Object.keys(G.RATE).map(k => `<span style="--c:${G.RATE_COL[k]}">${G.RATE[k]}${num(pj.r[k])}</span>`).join('')}</div>`;
  };
  // 今いる場所でできること（下の札）
  U.dock = () => {
    if (!G.S || !U.playing || !G.world.p) return; const W = G.world, acts = W.actions(), key = W.id + W.stamp + G.S.q + G.S.slot + acts.map(a => a.label).join(); if (key === dockKey) return; dockKey = key; const d = $('#dock'); d.innerHTML = ''; U.chips = [];
    const add = (label, icon, fn, look) => { const n = U.chips.length + 1, b = el('', `<span>${G.esc(label)}</span>`, 'button'); b.prepend(look ? Object.assign(G.pix.portrait(look, 48), { className: 'pf' }) : G.pix.icon16(icon || 'eye', 1.5)); if (n < 10) b.append(el('', n, 'kbd')); b.onclick = () => { b.blur(); if (!W.paused) fn(); }; const q = G.game.quest && G.game.quest(); if (q && q.go[0] === W.id && q.go[1] && label.includes(q.go[1])) b.classList.add('hot'); U.chips.push(fn); d.append(b); };
    if (W.p.kind === 'room') add('外へ', 'door', () => W.onLeave());
    acts.filter(a => !a.person).forEach(a => add(a.label, a.icon, () => W.go(a))); if (W.p.home) add('模様替え', 'sofa', () => G.game.decorate()); acts.filter(a => a.person).forEach(a => add(a.label, 'people', () => W.go(a), a.person.look)); if (W.p.kind === 'town') add('地図', 'map', () => G.game.map());
  };
  let prKey = null;
  U.prompt = () => { const n = G.world.near, p = $('#prompt'); let t = null; if (n && U.playing) t = n.kind === 'npc' ? (n.a.npc ? G.world.nameOf(n.a) + 'と話す' : '話しかける') : n.label; if (t !== prKey) { prKey = t; p.hidden = !t; if (t) p.innerHTML = `<kbd>スペース</kbd>${G.esc(t)}`; } if (t) { const [x, y] = G.world.toScreen(n.x, n.y, n.kind === 'npc' ? 62 : n.kind === 'door' ? 52 : 46); p.style.left = G.clamp(x, 120, innerWidth - 120) + 'px'; p.style.top = G.clamp(y, 100, innerHeight - 150) + 'px'; } };
  U.tip = (x, y, t) => { const d = $('#tip'); d.hidden = !t; if (t) { d.textContent = t; d.style.left = x + 'px'; d.style.top = y - 34 + 'px'; } };
  U.guide = t => { const g = $('#guide'); g.hidden = !t; if (t) g.innerHTML = `<em>はじめの一歩</em>${G.esc(t)}`; };
})();
