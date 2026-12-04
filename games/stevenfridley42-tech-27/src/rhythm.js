// リズム遊び。演奏＝譜面、舞踏会＝輪舞の輪、制作＝拍きざみ／こだま／響き合わせ
(() => {
  const U = G.ui, R = G.rhythm = {}, KEYS = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'], KN = ['D', 'F', 'J', 'K'], COL = ['#ff8a7a', '#ffd060', '#7ae0b0', '#8ab8ff'];
  const LV = { easy: { name: 'やさしい', win: [.11, .2], gap: .62, lanes: 2, cap: 1.15 }, normal: { name: 'ふつう', win: [.08, .15], gap: .4, lanes: 3, cap: 1.22 }, hard: { name: 'むずかしい', win: [.06, .115], gap: .24, lanes: 4, cap: 1.3 } };
  R.LV = LV; const lv = () => LV[G.S.opt.rhythm] || LV.normal, win = () => lv().win.map(w => w * (G.has('rhythm') ? 1.2 : 1)), lag = () => (G.S.opt.lag || 0) / 1000;
  R.mult = acc => acc < .5 ? .85 + acc * .3 : 1 + (acc - .5) * 2 * (lv().cap - 1);
  const HOW = {
    lanes: ['演奏の譜面', n => `右から流れてくる音符が、左の線に重なった瞬間に鍵を押します。<br>鍵：${[...Array(n).keys()].map(i => `<kbd>${laneKey(i, n)}</kbd>`).join(' ')}　（段をクリックしても弾けます）`],
    wheel: ['輪舞の輪', () => '針が輪をまわります。光る玉に針が重なった瞬間に<br><kbd>F</kbd>（金の玉）か <kbd>J</kbd>（薔薇の玉）を押します。<br>（輪の左半分・右半分をクリックしても同じ）'],
    beat: ['拍をきざむ', () => '広がった輪がちぢんで、星と重なった瞬間に<br><kbd>スペース</kbd>かクリック。ひらめきを逃さずつかもう。'],
    echo: ['こだま', () => '聞こえた短い旋律を、同じ順に弾き返します。<br>鍵：<kbd>D</kbd> <kbd>F</kbd> <kbd>J</kbd> <kbd>K</kbd>　（丸をクリックしてもよい）'],
    tune: ['響き合わせ', () => 'ゆれる弦の印が、光る帯の真ん中に来た瞬間に<br><kbd>スペース</kbd>かクリック。だんだん速くなります。'] };
  const laneKey = (i, n) => KN[n === 2 ? [1, 2][i] : n === 3 ? [1, 2, 3][i] : i];
  // はじめの札。戻り値 'go'|'auto'
  const intro = kind => new Promise(done => {
    const [t, f] = HOW[kind], v = U.el('veil low'), w = U.el('panel win small'); v.append(w);
    const draw = () => { w.innerHTML = `<h2><span>${t}</span></h2><div class="body rhow">${f(lv().lanes)}</div>`; const row = U.el('tabs'); row.style.marginTop = '12px'; for (const k in LV) { const b = U.el(G.S.opt.rhythm === k ? 'main' : '', LV[k].name, 'button'); b.onclick = () => { G.S.opt.rhythm = k; draw(); }; row.append(b); } w.append(row); const ft = U.el('foot'), a = U.el('', 'おまかせ', 'button'), g = U.el('main', 'はじめる（スペース）', 'button'); a.onclick = () => { pop(); done('auto'); }; g.onclick = () => { pop(); done('go'); }; ft.append(a, g); w.append(ft); };
    const pop = U.push(v, e => { if (e.repeat) return; if (['Space', 'Enter'].includes(e.code)) { e.preventDefault(); pop(); done('go'); } if (e.code === 'Escape') { pop(); done('auto'); } const ks = Object.keys(LV), i = ks.indexOf(G.S.opt.rhythm); if (e.code === 'ArrowRight') { G.S.opt.rhythm = ks[Math.min(2, i + 1)]; draw(); } if (e.code === 'ArrowLeft') { G.S.opt.rhythm = ks[Math.max(0, i - 1)]; draw(); } }); draw();
  });
  // 共通の舞台
  const stage = (w, h, cls, onKey, onPoint) => {
    const p = U.el('panel rgame ' + cls), c = document.createElement('canvas'), dp = 2; c.width = w * dp; c.height = h * dp; c.style.width = `min(${w}px,calc(100vw - 60px))`; const info = U.el('rinfo', '<span class="jd"></span><span class="cb"></span>'); p.append(c, info); const x = c.getContext('2d'); x.scale(dp, dp);
    const S = { x, w, h, judge: 0, combo: 0, max: 0, n: 0, sum: 0, p: 0, g: 0, m: 0, fx: [], on: true };
    S.mark = (q, X, Y, col) => { // q:2妙 1良 0失
      S.sum += [0, .62, 1][q]; S.n++; if (q) { S.combo++; S.max = Math.max(S.max, S.combo); q === 2 ? S.p++ : S.g++; } else { S.combo = 0; S.m++; } info.querySelector('.jd').textContent = ['おしい', '良い！', '見事！'][q]; info.querySelector('.jd').style.color = ['#9a8a7a', '#4a8ac0', '#d8503c'][q]; info.querySelector('.cb').textContent = S.combo > 2 ? S.combo + ' 連' : ''; S.fx.push({ X, Y, t: 0, q, col: col || '#fff' }); if (q && S.onHit) S.onHit(q); if (!q && S.onMiss) S.onMiss(); };
    S.drawFx = dt => { for (const f of S.fx) { f.t += dt; const k = f.t / .4; if (k > 1) continue; x.globalAlpha = 1 - k; x.strokeStyle = f.q === 2 ? '#fff2a0' : f.q ? f.col : '#7a6a6a'; x.lineWidth = 3; x.beginPath(); x.arc(f.X, f.Y, 10 + k * 22, 0, 7); x.stroke(); if (f.q === 2) for (let i = 0; i < 6; i++) { const a = i + f.t * 3; x.fillStyle = '#ffe27a'; x.fillRect(f.X + Math.cos(a) * (12 + k * 26) - 2, f.Y + Math.sin(a) * (12 + k * 26) - 2, 4, 4); } x.globalAlpha = 1; } S.fx = S.fx.filter(f => f.t < .4); };
    const pop = U.push(p, e => { if (e.repeat) return; if (/Key[DFJK]|Space|Enter|Arrow/.test(e.code)) e.preventDefault(); onKey(e.code); }); c.addEventListener('pointerdown', e => { const r = c.getBoundingClientRect(); onPoint((e.clientX - r.left) / r.width * w, (e.clientY - r.top) / r.height * h); });
    S.end = () => { S.on = false; pop(); }; return S;
  };
  const loop = (S, fn) => new Promise(done => { let last = performance.now(); const tick = t => { if (!S.on) return done(); const dt = Math.min(.06, (t - last) / 1000); last = t; let fin = false; try { fin = fn(dt); } catch (e) { console.error(e); fin = true; } if (fin) { S.end(); done(); } else requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  const bg = (x, w, h, a = '#3a2430', b = '#241820') => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, w, h); };
  const result = S => ({ acc: S.n ? S.sum / S.n : 0, max: S.max, p: S.p, g: S.g, m: S.m });

  // 曲の旋律から譜面を作る
  R.chart = (song, gap, limit = 26) => { const mel = song.notes.filter(n => n.v >= .5 && !['voice', 'drone', 'drum'].includes(n.inst)).sort((a, b) => a.t - b.t), out = []; let last = -9; for (const n of mel) { if (n.t > limit) break; if (n.t - last < gap) continue; last = n.t; out.push({ t: n.t, m: n.m }); } return out; };
  // ---- 演奏：四線譜 ----
  const lanes = async (spec, opt) => {
    const L = lv(), n = L.lanes, lead = 2.4, so = G.audio.play(spec, { vol: 1.1, tag: 'show', delay: lead }), t0 = G.audio.running() ? G.audio.cur.base : performance.now() / 1000 + lead, ch = R.chart(so, L.gap), ms = ch.map(c => c.m).sort((a, b) => a - b); ch.forEach(c => { c.l = Math.min(n - 1, Math.floor(ms.filter(m => m < c.m).length / ms.length * n)); });
    const W0 = 640, H0 = 40 * n + 34, hx = 92, sp = 190, ly = l => 34 + (n - 1 - l) * 40, now = () => G.audio.clock() - t0 - lag(), [w2, w1] = win();
    const press = l => { const t = now(), c = ch.find(c => !c.d && c.l === l && Math.abs(c.t - t) < w1); flash[l] = .15; if (c) { c.d = 1; const q = Math.abs(c.t - t) < w2 ? 2 : 1; S.mark(q, hx, ly(l), COL[l]); G.audio.sfx('hit'); } }, flash = [0, 0, 0, 0];
    const S = stage(W0, H0, 'lanes', k => { const i = KEYS.indexOf(k); if (i < 0) return; const l = n === 2 ? (i < 2 ? 0 : 1) : n === 3 ? i - 1 : i; if (l >= 0) press(l); }, (X, Y) => press(G.clamp(n - 1 - Math.floor((Y - 14) / 40), 0, n - 1))); S.onHit = opt.onHit; S.onMiss = opt.onMiss;
    R._t = { ch, now, press, key: c => c.l }; const end = (ch.length ? ch[ch.length - 1].t : 1) + 1.1, x = S.x;
    await loop(S, dt => {
      const t = now(); bg(x, W0, H0); for (let l = 0; l < n; l++) { flash[l] = Math.max(0, flash[l] - dt); x.fillStyle = flash[l] ? COL[l] + '55' : '#ffffff0c'; x.fillRect(0, ly(l) - 18, W0, 36); x.fillStyle = '#d8b88a'; x.fillRect(50, ly(l), W0 - 50, 2); x.fillStyle = COL[l]; x.fillRect(10, ly(l) - 13, 28, 28); x.fillStyle = '#2a1820'; x.font = '18px DotGothic16,sans-serif'; x.textAlign = 'center'; x.fillText(laneKey(l, n), 24, ly(l) + 7); }
      x.fillStyle = '#fff2c8'; x.fillRect(hx - 2, 10, 4, H0 - 20);
      for (const c of ch) { if (c.d) continue; if (t - c.t > w1) { c.d = 1; S.mark(0, hx, ly(c.l)); continue; } const X = hx + (c.t - t) * sp; if (X > W0 + 20) break; const y = ly(c.l); x.fillStyle = '#2a1820'; x.fillRect(X - 10, y - 11, 22, 22); x.fillStyle = COL[c.l]; x.fillRect(X - 8, y - 9, 18, 18); x.fillStyle = '#ffffff90'; x.fillRect(X - 6, y - 7, 7, 4); x.fillStyle = COL[c.l]; x.fillRect(X + 7, y - 22, 3, 14); }
      S.drawFx(dt); if (t < 0) { x.fillStyle = '#fff2c8'; x.font = '34px DotGothic16,sans-serif'; x.textAlign = 'center'; x.fillText(Math.ceil(-t / .8) > 3 ? '' : Math.ceil(-t / .8), W0 / 2, H0 / 2 + 12); } x.fillStyle = '#ffd060'; x.fillRect(0, H0 - 4, W0 * G.clamp(t / end, 0, 1), 4); return t > end;
    }); G.audio.stop(1); return result(S);
  };
  // ---- 舞踏会：輪舞の輪 ----
  const wheel = async (spec, opt) => {
    const lead = 2.6, so = G.audio.play({ ...spec, style: 'dance', meter: 3, bpm: Math.max(112, spec.bpm) }, { vol: 1.1, tag: 'show', delay: lead }), t0 = G.audio.running() ? G.audio.cur.base : performance.now() / 1000 + lead, spb = 60 / Math.max(112, spec.bpm), rev = spb * 6, hard = G.S.opt.rhythm, r = G.rng(spec.seed), ch = [];
    const pat = { easy: [[0, 3], [0, 2, 3]], normal: [[0, 2, 3, 5], [0, 3, 4], [0, 1, 3, 4]], hard: [[0, 1, 2, 3, 4.5], [0, 1.5, 3, 4, 5], [0, 1, 2, 3, 4, 5]] }[hard] || [[0, 3]]; const turns = Math.min(9, Math.floor(so.dur / rev)); for (let k = 0; k < turns; k++) for (const b of G.pick(pat, r)) ch.push({ t: k * rev + b * spb, c: r() < .5 ? 0 : 1 });
    const w = 380, h = 300, cx = w / 2, cy = h / 2, RR = 112, now = () => G.audio.clock() - t0 - lag(), [w2, w1] = win(), CC = ['#ffd060', '#ff8ab0'], ang = t => t / rev * Math.PI * 2 - Math.PI / 2;
    const press = c => { const t = now(), q = ch.find(a => !a.d && a.c === c && Math.abs(a.t - t) < w1); if (q) { q.d = 1; S.mark(Math.abs(q.t - t) < w2 ? 2 : 1, cx + Math.cos(ang(q.t)) * RR, cy + Math.sin(ang(q.t)) * RR, CC[c]); G.audio.sfx('hit'); } };
    const S = stage(w, h, 'wheel', k => { if (['KeyF', 'KeyD', 'ArrowLeft'].includes(k)) press(0); if (['KeyJ', 'KeyK', 'ArrowRight'].includes(k)) press(1); }, X => press(X < cx ? 0 : 1)), x = S.x, end = turns * rev + .3; R._t = { ch, now, press, key: c => c.c }; S.onHit = opt.onHit; S.onMiss = opt.onMiss;
    await loop(S, dt => {
      const t = now(); bg(x, w, h, '#46284a', '#281a30'); x.strokeStyle = '#e0b84860'; x.lineWidth = 14; x.beginPath(); x.arc(cx, cy, RR, 0, 7); x.stroke(); x.strokeStyle = '#f4e0b0'; x.lineWidth = 2; for (const q of [RR - 9, RR + 9]) { x.beginPath(); x.arc(cx, cy, q, 0, 7); x.stroke(); } for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 - Math.PI / 2; x.fillStyle = i % 3 ? '#f4e0b080' : '#fff2c8'; x.fillRect(cx + Math.cos(a) * (RR - 20) - 2, cy + Math.sin(a) * (RR - 20) - 2, 4, 4); }
      for (const q of ch) { if (q.d) continue; if (t - q.t > w1) { q.d = 1; S.mark(0, cx + Math.cos(ang(q.t)) * RR, cy + Math.sin(ang(q.t)) * RR); continue; } if (q.t - t > rev * .8) break; const a = ang(q.t), k = 1 - (q.t - t) / (rev * .8), X = cx + Math.cos(a) * RR, Y = cy + Math.sin(a) * RR; x.globalAlpha = Math.min(1, k * 1.6); x.fillStyle = '#2a1820'; x.beginPath(); x.arc(X, Y, 14, 0, 7); x.fill(); x.fillStyle = CC[q.c]; x.beginPath(); x.arc(X, Y, 11, 0, 7); x.fill(); x.fillStyle = '#3a2430'; x.font = '13px DotGothic16,sans-serif'; x.textAlign = 'center'; x.fillText(q.c ? 'J' : 'F', X, Y + 5); x.globalAlpha = 1; }
      const a = ang(Math.max(t, -.001)); x.strokeStyle = '#fff8e0'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * (RR + 14), cy + Math.sin(a) * (RR + 14)); x.stroke(); x.fillStyle = '#e0b848'; x.beginPath(); x.arc(cx, cy, 9, 0, 7); x.fill(); S.drawFx(dt); if (t < 0) { x.fillStyle = '#fff2c8'; x.font = '30px DotGothic16,sans-serif'; x.textAlign = 'center'; const k = Math.ceil(-t / .85); x.fillText(k > 3 ? '' : k, cx, cy - 24); } return t > end;
    }); G.audio.stop(1); return result(S);
  };
  // ---- 制作1：拍をきざむ ----
  const beat = async p => {
    const r = G.rng(p.seed), N = { easy: 8, normal: 11, hard: 15 }[G.S.opt.rhythm] || 11, gap = { easy: 1.0, normal: .76, hard: .58 }[G.S.opt.rhythm] || .76, w = 560, h = 230, t0 = performance.now() / 1000 + 1.4, now = () => performance.now() / 1000 - t0, [w2, w1] = win(), ch = [], sc = [62, 64, 65, 69, 71, 74, 76]; let t = 0; for (let i = 0; i < N; i++) { ch.push({ t, X: 60 + r() * (w - 120), Y: 55 + r() * (h - 110), m: G.pick(sc, r) }); t += r() < .25 ? gap * .75 : r() < .2 ? gap * 1.5 : gap; }
    const press = () => { const t = now(), c = ch.find(c => !c.d && Math.abs(c.t - t) < w1 * 1.2); if (c) { c.d = 1; S.mark(Math.abs(c.t - t) < w2 * 1.1 ? 2 : 1, c.X, c.Y, '#ffd060'); G.audio.note(c.m, G.era().insts[p.inst].type); } else if (t > -.3) { const c = ch.find(c => !c.d && c.t - t < .4); if (c) { c.d = 1; S.mark(0, c.X, c.Y); G.audio.sfx('miss'); } } };
    const S = stage(w, h, 'beat', k => { if (/Space|Enter|Key/.test(k)) press(); }, press), x = S.x, end = t + .3; R._t = { ch, now, press, key: () => 0 };
    await loop(S, dt => { const t = now(); bg(x, w, h, '#2f3560', '#1f2140'); const sr = G.rng(5); for (let i = 0; i < 50; i++) { x.fillStyle = '#ffffff30'; x.fillRect(sr() * w, sr() * h, 2, 2); } ch.forEach((c, i) => { if (c.d) return; if (t - c.t > w1 * 1.2) { c.d = 1; S.mark(0, c.X, c.Y); return; } const k = c.t - t; if (k > 1.15) return; if (ch[i + 1] && !ch[i + 1].d && ch[i + 1].t - t < 1.15) { x.strokeStyle = '#ffffff28'; x.lineWidth = 2; x.beginPath(); x.moveTo(c.X, c.Y); x.lineTo(ch[i + 1].X, ch[i + 1].Y); x.stroke(); } x.globalAlpha = G.clamp((1.15 - k) * 3, 0, 1); star(x, c.X, c.Y, 14, '#ffd860'); x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.beginPath(); x.arc(c.X, c.Y, 15 + Math.max(0, k) * 46, 0, 7); x.stroke(); x.globalAlpha = 1; }); S.drawFx(dt); return t > end; }); return result(S);
  };
  const star = (x, X, Y, R, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, q = i % 2 ? R * .45 : R; x.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } x.fill(); };
  // ---- 制作2：こだま ----
  const echo = async p => {
    const r = G.rng(p.seed + 9), len = { easy: [3, 3, 4], normal: [3, 4, 5], hard: [4, 5, 6] }[G.S.opt.rhythm] || [3, 4, 5], inst = G.era().insts[p.inst].type, sc = [62, 65, 69, 72], w = 520, h = 190, px = i => 90 + i * 113; let seq = [], mode = 'wait', at = performance.now() / 1000 + 1, idx = 0, round = -1, lit = -1, litT = 0, need = 0;
    const press = i => { if (mode !== 'play' || i < 0) return; G.audio.note(sc[i], inst); lit = i; litT = .2; const t = performance.now() / 1000, ok = seq[idx].k === i, dv = idx === 0 ? 0 : Math.abs((t - need) - seq[idx].g); S.mark(ok ? dv < .22 ? 2 : 1 : 0, px(i), 90, COL[i]); need = t; if (++idx >= seq.length) { mode = 'wait'; at = t + .8; } };
    const S = stage(w, h, 'echo', k => press(KEYS.indexOf(k)), X => press(G.clamp(Math.round((X - 90) / 113), 0, 3))), x = S.x;
    await loop(S, dt => {
      const t = performance.now() / 1000; litT -= dt; if (litT <= 0) lit = -1;
      if (mode === 'wait' && t > at) { round++; if (round >= len.length) return true; seq = []; let g = 0; for (let i = 0; i < len[round]; i++) { R._t = { seq: () => seq, mode: () => mode, press }; seq.push({ k: Math.floor(r() * 4), g }); g = r() < .3 ? .7 : .42; } mode = 'listen'; idx = 0; at = t + .3; }
      if (mode === 'listen' && t > at) { if (idx < seq.length) { const c = seq[idx]; G.audio.note(sc[c.k], inst); lit = c.k; litT = .26; idx++; at = t + (seq[idx] ? seq[idx].g : .55); } else { mode = 'play'; idx = 0; need = t; at = t + 6; } }
      if (mode === 'play' && t > at) { while (idx++ < seq.length) S.mark(0, w / 2, 90); mode = 'wait'; at = t + .6; }
      bg(x, w, h, '#2f5048', '#1c332e'); x.font = '17px DotGothic16,sans-serif'; x.textAlign = 'center'; x.fillStyle = '#eaf6e0'; x.fillText(mode === 'listen' ? '聴いて…' : mode === 'play' ? '弾き返そう！' : '', w / 2, 30); for (let i = 0; i < 4; i++) { const on = lit === i; x.fillStyle = '#14251f'; x.beginPath(); x.arc(px(i), 92, on ? 45 : 39, 0, 7); x.fill(); x.fillStyle = on ? '#fff6d0' : mode === 'play' ? COL[i] : COL[i] + '88'; x.beginPath(); x.arc(px(i), 92, on ? 41 : 35, 0, 7); x.fill(); x.fillStyle = '#2a2020'; x.font = '22px DotGothic16,sans-serif'; x.fillText(KN[i], px(i), 100); } for (let i = 0; i < seq.length; i++) { x.fillStyle = (mode === 'listen' ? i < idx : i < idx) ? '#ffd860' : '#ffffff40'; x.fillRect(w / 2 - seq.length * 10 + i * 20 + 3, 160, 13, 10); } S.drawFx(dt); return false;
    }); return result(S);
  };
  // ---- 制作3：響き合わせ ----
  const tune = async p => {
    const r = G.rng(p.seed + 21), N = 7, w = 560, h = 180, sp0 = { easy: 1.5, normal: 2.0, hard: 2.6 }[G.S.opt.rhythm] || 2, wd = { easy: .17, normal: .13, hard: .1 }[G.S.opt.rhythm] || .13, inst = G.era().insts[p.inst].type, sc = [62, 64, 65, 67, 69, 71, 74]; let i = 0, ph = 0, tgt = .2 + r() * .6, pause = .7, shake = 0, pos = 0;
    const press = () => { if (pause > 0 || i >= N) return; const d = Math.abs(pos - tgt), X = 50 + tgt * (w - 100); S.mark(d < wd * .4 ? 2 : d < wd ? 1 : 0, X, 92, '#ffd060'); if (d < wd) { G.audio.note(sc[i], inst, .8); G.audio.note(sc[i] - 12, inst, .8, .4); shake = .5; } else G.audio.sfx('miss'); i++; tgt = .12 + r() * .76; pause = .45; };
    const S = stage(w, h, 'tune', k => { if (/Space|Enter|Key/.test(k)) press(); }, press), x = S.x; let el = 0; R._t = { d: () => pause > 0 ? 9 : Math.abs(pos - tgt), press };
    await loop(S, dt => { el += dt; if (pause > 0) pause -= dt; else ph += dt * (sp0 + i * .22); shake = Math.max(0, shake - dt); pos = (1 - Math.cos(ph)) / 2; bg(x, w, h, '#58382c', '#34201c'); const X = v => 50 + v * (w - 100); const g = x.createLinearGradient(X(tgt - wd), 0, X(tgt + wd), 0); g.addColorStop(0, '#ffd06000'); g.addColorStop(.5, '#ffe890'); g.addColorStop(1, '#ffd06000'); x.fillStyle = g; x.fillRect(X(tgt - wd), 50, X(tgt + wd) - X(tgt - wd), 84); for (let k = 0; k < 4; k++) { x.strokeStyle = '#f4e0b8'; x.lineWidth = 1 + k * .6; x.beginPath(); for (let q = 0; q <= 60; q++) { const u = q / 60; x.lineTo(X(u), 62 + k * 20 + Math.sin(u * Math.PI * (3 + k)) * Math.sin(el * 40) * shake * 14); } x.stroke(); } x.fillStyle = '#e8503c'; x.beginPath(); x.moveTo(X(pos) - 11, 34); x.lineTo(X(pos) + 11, 34); x.lineTo(X(pos), 52); x.fill(); x.fillStyle = '#fff2c8'; x.fillRect(X(pos) - 1.5, 50, 3, 84); x.font = '15px DotGothic16,sans-serif'; x.textAlign = 'right'; x.fillText(`${Math.min(i + 1, N)} / ${N}`, w - 14, 24); S.drawFx(dt); return i >= N && pause <= 0; }); return result(S);
  };
  const GAMES = { lanes, wheel, beat, echo, tune };
  // 遊んで倍率を返す
  R.play = async (kind, arg, opt = {}) => {
    const k = G.fast ? 'auto' : await intro(kind); if (k === 'auto') return { mult: 1, auto: true, acc: null };
    const co = G.world.camOff; G.world.camOff = 46; const r = await GAMES[kind](arg, opt); G.world.camOff = co; r.mult = R.mult(r.acc); const key = kind + G.S.opt.rhythm; r.best = r.acc > (G.S.best[key] || 0); if (r.best) G.S.best[key] = +r.acc.toFixed(3); if (r.acc > .85) G.addAb('play', .4); return r;
  };
  R.rank = a => a === null ? 'おまかせ' : a >= .95 ? '神がかり' : a >= .82 ? '見事' : a >= .62 ? '上出来' : a >= .42 ? 'まずまず' : '練習あるのみ';
})();
