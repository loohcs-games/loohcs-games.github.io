// ===== 任務の小ゲーム：潜入・交渉・翻訳・観測・光学・鑑定 =====
const MG = { on: false, cleanup: null };
function mgOpen(title, sub, html) {
  let el = $('#mg'); if (!el) { el = document.createElement('div'); el.id = 'mg'; $('#modal').parentNode.appendChild(el); }
  el.className = ''; el.innerHTML = `<div class="mgbox"><div class="mghead"><b>${title}</b><span>${sub || ''}</span></div><div class="mgbody">${html}</div></div>`;
  MG.on = true; return el;
}
function mgClose() { const el = $('#mg'); if (el) { el.className = 'hidden'; el.innerHTML = ''; } if (MG.cleanup) MG.cleanup(); MG.cleanup = null; MG.on = false; ENG.keys = {}; }
function mgEnd(cb, res, title, text) {
  const el = $('#mg .mgbody'); if (MG.cleanup) MG.cleanup(); MG.cleanup = null;
  const box = document.createElement('div'); box.className = 'mgres ' + (res.ok || res.genuine ? 'ok' : 'ng');
  box.innerHTML = `<b>${title}</b><p>${text.replace(/\n/g, '<br>')}</p><button class="btn green">続ける</button>`;
  el.appendChild(box); box.querySelector('button').onclick = () => { mgClose(); cb(res); };
}
(() => {
  const _ub = uiBlocking; uiBlocking = () => MG.on || _ub();
  const _hk = onHotkey; onHotkey = k => { if (MG.on) return; return _hk(k); };
})();
const shuf = (a, R = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ================= 1. 夜の館への潜入 =================
const MANSIONS = [
  ['####################',
   '#E.....#.....S#BBBB#',
   '#......#......#....#',
   '#S.TT..D...TT.D....#',
   '#......#......#..S.#',
   '###D####......####D#',
   '#S.....#.S....#....#',
   '#..TT..D......D.TT.#',
   '#......#####D##....#',
   '#BB....#S.........S#',
   '#......#......B....#',
   '#S....S#..TT..B...B#',
   '####################'],
  ['####################',
   '#BB..S#......#S..BB#',
   '#.....D..TT..D.....#',
   '#.TT..#......#..T..#',
   '#S....#S....S#....S#',
   '##D####..##..####D##',
   '#......D.#S..D.....#',
   '#S.TT..#.#...#.TT..#',
   '#......#.D...#....B#',
   '###D####.#####D#####',
   '#E.......S.........#',
   '#S..TT......TT....S#',
   '####################'],
  ['####################',
   '#S..B#B..S#S...TT.E#',
   '#...D#...D#D.......#',
   '#.TT.#.TT.#........#',
   '#....#....#S..###D##',
   '##D###D####...#....#',
   '#..........D..D..S.#',
   '#S.TT.......S.#....#',
   '#.....S##D##..#BB.B#',
   '#######S...#..######',
   '#......D.T.#..D...S#',
   '#BB..S.#...#S.#BB..#',
   '####################'],
];
function mgStealth(o, cb) {
  const R = Math.random, M = (o.map || MANSIONS[Math.floor(R() * MANSIONS.length)]).map(r => r.split('')), H = M.length, W = M[0].length, TS = 32;
  const lvl = o.level || 0, p = G.p;
  const solid = (x, y) => x < 0 || y < 0 || x >= W || y >= H || '#BT'.includes(M[y][x]);
  const opaque = (x, y) => x < 0 || y < 0 || x >= W || y >= H || '#B'.includes(M[y][x]);
  const floors = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!solid(x, y)) floors.push([x, y]);
  let ex, ey; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (M[y][x] === 'E') { ex = x; ey = y; }
  const shelves = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (M[y][x] === 'B') shelves.push([x, y]);
  const target = pick(shelves.filter(([x, y]) => Math.hypot(x - ex, y - ey) > 8)) || pick(shelves);
  const searched = new Set();
  const bfs = (sx, sy, tx, ty) => { const prev = new Map(), k = (x, y) => y * W + x, q = [[sx, sy]]; prev.set(k(sx, sy), null); while (q.length) { const [x, y] = q.shift(); if (x === tx && y === ty) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (solid(nx, ny) || prev.has(k(nx, ny))) continue; prev.set(k(nx, ny), [x, y]); q.push([nx, ny]); } } const path = []; let c = [tx, ty]; if (!prev.has(k(tx, ty))) return []; while (c && !(c[0] === sx && c[1] === sy)) { path.unshift(c); c = prev.get(k(c[0], c[1])); } return path; };
  const far = floors.filter(([x, y]) => Math.hypot(x - ex, y - ey) > 6);
  const nG = Math.min(5, 2 + lvl), guards = [];
  for (let i = 0; i < nG; i++) { const [x, y] = pick(far); guards.push({ x, y, fx: 1, fy: 0, path: [], wait: R() * 2, sus: 0, step: 0, spd: (i === nG - 1 && lvl >= 2 ? .3 : .42) - lvl * .02, alert: null, kind: o.kinds ? o.kinds[Math.min(i, o.kinds.length - 1)] : i === 0 ? '主人' : i === 1 ? '召使い' : '見張り' }); }
  const pl = { x: ex, y: ey, fx: 0, fy: 1, mv: 0, item: false, srch: 0, still: 0 };
  let peb = 3, peMark = null, time = 0, maxSus = 0, done = false, msg = '窓から忍び込んだ。書棚を探せ。', msgT = 3;
  const LIMIT = 200 - lvl * 15;
  const el = mgOpen(o.title || `夜の館 ― ${o.owner}の書斎`, `「${o.item}」を探す`, `<div class="mgst"><canvas width="${W * TS}" height="${H * TS}"></canvas><div class="mgside">
    <div class="mgkey"><b>操作</b>矢印 / WASD：移動<br>E（書棚の前で押し続ける）：探す<br>スペース：小石を投げて物音を立てる<br>濃い影（カーテン）の上で止まれば見つかりにくい</div>
    <div class="mgstat"></div><button class="btn sm gray mgquit">あきらめて窓から出る</button></div></div>`);
  const cv = el.querySelector('canvas'), X = cv.getContext('2d'), stEl = el.querySelector('.mgstat');
  el.querySelector('.mgquit').onclick = () => finish(false, 'leave');
  const keys = {}; const kd = e => { const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'e', 'w', 'a', 's', 'd'].includes(k)) { e.preventDefault(); e.stopImmediatePropagation(); } keys[k] = true; const qd = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] }[k]; if (qd && !e.repeat) pl.q = qd; if (k === ' ' && !done) throwPebble(); };
  const ku = e => { keys[e.key.toLowerCase()] = false; };
  addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
  let raf, last = performance.now();
  MG.cleanup = () => { cancelAnimationFrame(raf); removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); };
  const hidden = () => M[pl.y][pl.x] === 'S' && pl.still > .25;
  function sees(g) {
    const dx = pl.x - g.x, dy = pl.y - g.y, d = Math.hypot(dx, dy);
    if (d > 5.5 || d < .01) return d < .01 ? 2 : 0;
    if ((dx * g.fx + dy * g.fy) / d < Math.cos(0.85)) return d <= 1.1 ? 1 : 0;
    const n = Math.ceil(d * 2); for (let i = 1; i < n; i++) { const x = Math.round(g.x + dx * i / n), y = Math.round(g.y + dy * i / n); if (opaque(x, y)) return 0; }
    if (hidden() && d > 1.5) return 0;
    return 1.6 - d / 4.5;
  }
  function throwPebble() {
    if (peb <= 0) { say('小石がもうない。'); return; }
    let x = pl.x, y = pl.y; for (let i = 0; i < 5; i++) { if (solid(x + pl.fx, y + pl.fy)) break; x += pl.fx; y += pl.fy; }
    peb--; peMark = { x, y, t: 1.2 }; say('カツン……！ 物音を立てた。');
    guards.forEach(g => { if (Math.hypot(g.x - x, g.y - y) < 8 && !g.alert) { g.path = bfs(g.x, g.y, x, y); g.wait = 0; g.inv = 2.5; } });
  }
  function say(t) { msg = t; msgT = 2.5; }
  function finish(ok, how, extra = {}) {
    if (done) return; done = true;
    const seen = maxSus > .55, q = clamp(.95 - maxSus * .3 - time / LIMIT * .2, .45, 1);
    const res = { ok, how, q, seen, ...extra };
    const T = { ok: ['写本を持ち出した！', `「${o.item}」を抱え、窓から夜の闇へ。\n${seen ? '危うく見つかるところだった。' : '誰にも気づかれなかった。'}`], leave: ['何も取らずに抜け出した', '今夜はあきらめた。また日を改めよう。'], talk: ['言い訳で切り抜けた', '「書斎を間違えまして……」苦しい言い訳だったが、追い出されるだけで済んだ。'], run: ['走って逃げた', '背後で叫び声。闇に紛れてなんとか逃げ切った。'], caught: ['捕まった……', '腕をつかまれ、灯りの下に引き出された。'] };
    const [a, b] = T[ok ? 'ok' : how]; mgEnd(cb, res, a, b);
  }
  function caught(g) {
    done = true; MG.cleanup(); draw();
    const prT = clamp(.25 + p.stats.rhet / 140 - lvl * .05, .1, .85), prR = clamp(.35 + p.stats.obs / 200 + (pl.item ? -.1 : 0), .15, .8);
    const box = document.createElement('div'); box.className = 'mgres ng';
    box.innerHTML = `<b>「誰だ！」 ― ${g.kind}に見つかった</b><p>どうする？</p><div class="mgch"><button class="btn" data-k="talk">言い訳をする（成功${Math.round(prT * 100)}%）${pl.item ? '・写本は置いていく' : ''}</button><button class="btn" data-k="run">走って逃げる（成功${Math.round(prR * 100)}%）${pl.item ? '・写本を抱えたまま' : ''}</button><button class="btn gray" data-k="give">観念する</button></div>`;
    el.querySelector('.mgbody').appendChild(box);
    box.querySelectorAll('button').forEach(b => b.onclick = () => { box.remove(); done = false; const k = b.dataset.k;
      if (k === 'talk') return finish(false, chance(prT) ? 'talk' : 'caught');
      if (k === 'run') { if (chance(prR)) return pl.item ? (maxSus = 1, finish(true, 'ok', { seen: true })) : finish(false, 'run'); return finish(false, 'caught'); }
      finish(false, 'caught'); });
  }
  function step(dt) {
    if (done) return;
    time += dt; if (msgT > 0) msgT -= dt; if (peMark) { peMark.t -= dt; if (peMark.t <= 0) peMark = null; }
    if (time > LIMIT) { say('東の空が白んできた……'); return finish(false, pl.item ? 'run' : 'leave'); }
    // 自分
    pl.mv -= dt; pl.still += dt;
    const dir = pl.q && pl.mv <= 0 ? pl.q : keys.arrowup || keys.w ? [0, -1] : keys.arrowdown || keys.s ? [0, 1] : keys.arrowleft || keys.a ? [-1, 0] : keys.arrowright || keys.d ? [1, 0] : null;
    if (dir && pl.mv <= 0) { pl.fx = dir[0]; pl.fy = dir[1]; pl.srch = 0; if (!solid(pl.x + dir[0], pl.y + dir[1])) { pl.x += dir[0]; pl.y += dir[1]; pl.still = 0; } pl.mv = .15; pl.q = null; }
    // 書棚を探す
    const sx = pl.x + pl.fx, sy = pl.y + pl.fy;
    if (keys.e && M[sy] && M[sy][sx] === 'B' && !pl.item) {
      const k = sy * W + sx; if (searched.has(k)) { say('この棚はもう調べた。'); }
      else { pl.srch += dt; pl.still = 0; if (pl.srch > 1.4) { searched.add(k); pl.srch = 0; if (sx === target[0] && sy === target[1]) { pl.item = true; say(`あった！「${o.item}」だ。窓（入ってきた所）へ戻れ！`); } else say(pick(['ここは祈祷書ばかりだ。', '帳簿しかない。', '空の箱だ……', '詩集の棚だ。ちがう。'])); } }
    } else pl.srch = 0;
    if (pl.item && pl.x === ex && pl.y === ey) return finish(true, 'ok');
    // 見張り
    for (const g of guards) {
      g.step -= dt;
      if (g.inv > 0) g.inv -= dt;
      if (g.step <= 0) {
        g.step = g.alert ? g.spd * .7 : g.spd;
        if (g.path.length) { const [nx, ny] = g.path.shift(); g.fx = Math.sign(nx - g.x); g.fy = Math.sign(ny - g.y); g.x = nx; g.y = ny; }
        else if ((g.wait -= g.spd) <= 0) { const t = g.sus > .4 ? [pl.x, pl.y] : pick(floors); g.path = bfs(g.x, g.y, t[0], t[1]).slice(0, g.sus > .4 ? 3 : 14); g.wait = 1 + R() * 2; }
        else if (R() < .3) { const d = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); g.fx = d[0]; g.fy = d[1]; }
      }
      const s = sees(g);
      if (s > 0) { g.sus += dt * s * (1.1 + lvl * .15) * (pl.item ? 1.2 : 1) * (o.disguise ? .6 : 1); if (g.sus > .4 && !g.path.length) g.path = bfs(g.x, g.y, pl.x, pl.y).slice(0, 2); }
      else g.sus = Math.max(0, g.sus - dt * .25);
      maxSus = Math.max(maxSus, Math.min(1, g.sus));
      if (g.sus >= 1 || (g.x === pl.x && g.y === pl.y)) return caught(g);
    }
  }
  function draw() {
    X.fillStyle = '#0d0f1c'; X.fillRect(0, 0, cv.width, cv.height);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = M[y][x], px = x * TS, py = y * TS;
      if (c === '#') { X.fillStyle = '#2a2638'; X.fillRect(px, py, TS, TS); X.fillStyle = '#3a3450'; X.fillRect(px, py, TS, 6); continue; }
      X.fillStyle = (x + y) % 2 ? '#2e2a24' : '#332e27'; X.fillRect(px, py, TS, TS);
      if (c === 'D') { X.fillStyle = '#4a3420'; X.fillRect(px + 4, py + 4, TS - 8, TS - 8); }
      if (c === 'S') { X.fillStyle = '#12101c'; X.fillRect(px, py, TS, TS); X.fillStyle = '#5a1e2a'; for (let i = 0; i < 4; i++) X.fillRect(px + 3 + i * 7, py + 2, 4, TS - 4); }
      if (c === 'T') { X.fillStyle = '#5a3a1e'; X.fillRect(px + 2, py + 6, TS - 4, TS - 12); X.fillStyle = '#7a5a30'; X.fillRect(px + 2, py + 6, TS - 4, 4); }
      if (c === 'B') { const k = y * W + x; X.fillStyle = '#4a2e18'; X.fillRect(px + 1, py + 1, TS - 2, TS - 2); ['#8a3a2a', '#2a5a8a', '#3a7a3a', '#b08a3a', '#6a3a7a'].forEach((cc, i) => { X.fillStyle = cc; X.fillRect(px + 4 + i * 5, py + 5, 4, 10); X.fillRect(px + 5 + i * 5, py + 18, 4, 10); }); if (searched.has(k)) { X.fillStyle = 'rgba(0,0,0,.55)'; X.fillRect(px, py, TS, TS); } else if (p.stats.obs >= 45 && x === target[0] && y === target[1] && Math.sin(time * 3) > .6) { X.strokeStyle = '#ffd870'; X.strokeRect(px + 1.5, py + 1.5, TS - 3, TS - 3); } }
      if (c === 'E') { X.fillStyle = '#3a5a8a'; X.fillRect(px + 4, py + 2, TS - 8, 10); X.fillStyle = '#ffd870'; X.font = '10px sans-serif'; X.fillText('窓', px + 10, py + 26); }
    }
    // 視界
    for (const g of guards) {
      const a0 = Math.atan2(g.fy, g.fx), cx = g.x * TS + TS / 2, cy = g.y * TS + TS / 2;
      X.fillStyle = g.sus > .4 ? 'rgba(255,90,60,.18)' : 'rgba(255,220,120,.12)';
      X.beginPath(); X.moveTo(cx, cy);
      for (let i = 0; i <= 16; i++) { const a = a0 - .85 + 1.7 * i / 16; let d = 0; while (d < 5.5) { d += .25; if (opaque(Math.round(g.x + Math.cos(a) * d), Math.round(g.y + Math.sin(a) * d))) break; } X.lineTo(cx + Math.cos(a) * d * TS, cy + Math.sin(a) * d * TS); }
      X.closePath(); X.fill();
    }
    if (peMark) { X.strokeStyle = `rgba(255,255,255,${peMark.t})`; X.beginPath(); X.arc(peMark.x * TS + 16, peMark.y * TS + 16, 8 + (1.2 - peMark.t) * 30, 0, 7); X.stroke(); }
    const fig = (x, y, body, head, extra) => { const cx = x * TS + 16, cy = y * TS + 16; X.fillStyle = 'rgba(0,0,0,.4)'; X.beginPath(); X.ellipse(cx, cy + 11, 10, 4, 0, 0, 7); X.fill(); X.fillStyle = body; X.fillRect(cx - 7, cy - 4, 14, 14); X.fillStyle = head; X.beginPath(); X.arc(cx, cy - 8, 6, 0, 7); X.fill(); if (extra) extra(cx, cy); };
    for (const g of guards) fig(g.x, g.y, g.kind === '主人' ? '#6a2a3a' : g.kind === '召使い' ? '#6a6a5a' : '#4a4a6a', '#e0b890', (cx, cy) => { X.fillStyle = '#ffcc55'; X.beginPath(); X.arc(cx + g.fx * 9, cy + g.fy * 9, 3, 0, 7); X.fill(); if (g.sus > .3) { X.fillStyle = g.sus > .7 ? '#ff4a3a' : '#ffd870'; X.font = 'bold 16px sans-serif'; X.fillText(g.sus > .7 ? '！' : '？', cx - 6, cy - 18); } });
    fig(pl.x, pl.y, hidden() ? 'rgba(40,40,60,.6)' : '#2a3a5a', hidden() ? 'rgba(200,170,140,.5)' : '#f0c8a0', (cx, cy) => { if (pl.item) { X.fillStyle = '#c8a050'; X.fillRect(cx + 4, cy - 2, 7, 9); } if (pl.srch > 0) { X.fillStyle = '#000'; X.fillRect(cx - 14, cy - 24, 28, 5); X.fillStyle = '#ffd870'; X.fillRect(cx - 14, cy - 24, 28 * pl.srch / 1.4, 5); } });
    if (msgT > 0) { X.fillStyle = 'rgba(0,0,0,.7)'; X.fillRect(0, cv.height - 30, cv.width, 30); X.fillStyle = '#ffe8b0'; X.font = '15px sans-serif'; X.fillText(msg, 12, cv.height - 10); }
    const left = Math.max(0, LIMIT - time);
    stEl.innerHTML = `<div>夜明けまで <b>${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}</b></div><div>小石 <b>${'●'.repeat(peb)}${'○'.repeat(3 - peb)}</b></div><div>写本 <b>${pl.item ? '手に入れた！' : '探している'}</b></div><div>調べた棚 ${searched.size}/${shelves.length}</div><div class="mgsus">気配 <i style="width:${maxSus * 100}%"></i></div><div class="dim">${hidden() ? '影に隠れている' : ''}</div>`;
  }
  function loop(t) { const dt = Math.min(.05, (t - last) / 1000); last = t; step(dt); draw(); if (!done) raf = requestAnimationFrame(loop); }
  raf = requestAnimationFrame(loop);
}

// ================= 2. 司書との交渉 =================
const NEG_ARGS = {
  piety: ['敬虔', '教父の言葉を引き、学問は神への奉仕だと説く'],
  learn: ['学識', 'アリストテレスを引いて、この写本の価値を論じる'],
  gain: ['利益', '写本の写しを一部、修道院に寄進すると約束する'],
  honor: ['名誉', 'あなたの名が論文の献辞に残ると持ちかける'],
  humble: ['謙遜', '若輩の身を詫び、どうか一目だけと頭を下げる'],
  threat: ['圧力', '司教さまもこの研究を気にかけておられる、とほのめかす'],
  gift: ['贈り物', '用意した葡萄酒と蝋燭を差し出す'],
};
const PERS = {
  '頑固': { like: ['learn', 'humble'], hate: ['gain'], say: '「規則は規則だ。写本は外に出さん」' },
  '信心深い': { like: ['piety', 'humble'], hate: ['threat'], say: '「この書は祈りのためにある。俗な目的には貸せぬ」' },
  '欲深い': { like: ['gain', 'gift'], hate: ['piety'], say: '「ふむ。貸してもよいが、こちらに何の得がある？」' },
  '虚栄心が強い': { like: ['honor', 'gift'], hate: ['humble'], say: '「わしの蔵書の価値がわかる者など、そうはおらん」' },
  '学究肌': { like: ['learn', 'honor'], hate: ['gift'], say: '「あなたはこの写本の何を知っている？」' },
};
const RETORT = [
  ['「若造に、この写本の何がわかる？」', 'learn'], ['「それは神の御心にかなうのか？」', 'piety'], ['「貸したとして、わしに何が残る？」', 'gain'],
  ['「口のうまい男は信用ならん」', 'humble'], ['「誰の名も残らぬ仕事に、なぜ手を貸す？」', 'honor'],
];
function mgNegotiate(o, cb) {
  const K = o.keeper, P = PERS[K.persona], p = G.p, pw = 1 + p.stats.rhet / 250;
  let favor = 0, pat = 5, round = 0, used = {}, learned = (o.learned || []).slice(), hand = [], retort = null, done = false, giftUsed = false;
  const deck = () => { const all = Object.keys(NEG_ARGS).filter(k => k !== 'gift'); const h = shuf(all).slice(0, 4); if (o.gift && !giftUsed) h[3] = 'gift'; return h; };
  const el = mgOpen(`説得 ― ${K.name}`, `「${o.item}」を貸してもらう`, `<div class="mgneg"><div class="ngL"><div class="ngface">${K.name}<small>（性格：${learned.length ? K.persona : '？？？'}）</small></div><div class="ngsay parch"></div><div class="ngbar"><span>好感</span><i class="fav"></i><em>10で成功</em></div><div class="ngbar"><span>忍耐</span><i class="pat"></i></div><div class="nglearn"></div></div><div class="ngR"><div class="nghint">手札から一枚を選んで論じる。相手の好みに合う札は強い。同じ種類の札を続けると効き目が落ちる。</div><div class="nghand"></div><div class="nglog"></div></div></div>`);
  const $s = s => el.querySelector(s);
  function show(line) {
    $s('.ngsay').innerHTML = line;
    $s('.fav').style.width = Math.min(100, favor * 10) + '%'; $s('.pat').style.width = pat * 20 + '%';
    $s('.nglearn').innerHTML = learned.length ? 'わかったこと：<br>' + learned.map(x => '・' + x).join('<br>') : '';
    $s('.nghand').innerHTML = hand.map((k, j) => `<button class="ngc ${k}" data-j="${j}"><b>${NEG_ARGS[k][0]}</b><span>${NEG_ARGS[k][1]}</span>${used[k] ? `<i>使った ${used[k]}回</i>` : ''}</button>`).join('');
    $s('.nghand').querySelectorAll('button').forEach(b => b.onclick = () => play(hand[+b.dataset.j]));
  }
  function addLog(t) { $s('.nglog').insertAdjacentHTML('afterbegin', `<div>${t}</div>`); }
  function learn(t) { if (!learned.includes(t)) learned.push(t); }
  function play(k) {
    if (done) return;
    round++; let d, react;
    const like = P.like.includes(k), hate = P.hate.includes(k), rep = used[k] || 0; used[k] = rep + 1;
    if (k === 'gift') giftUsed = true;
    if (k === 'threat') { d = hate ? 0 : 3 * pw - rep * 1.5; pat -= hate ? 3 : 2; react = hate ? '「脅しか。神の家でそのような口をきくとは！」' : '「……司教さまが、だと？」（顔色が変わった。だが気分は悪そうだ）'; if (hate) learn(`${NEG_ARGS[k][0]}は逆効果（${K.persona}）`); }
    else if (like) { d = (k === 'gift' ? 3.5 : 2.6) * pw - rep * .8; react = pick(['「ほう……」（身を乗り出した）', '「なるほど、そういう話なら」', '（目が光った。手応えがある）']); learn(`${NEG_ARGS[k][0]}の話を好む`); }
    else if (hate) { d = -1; pat -= 1; react = pick(['「くだらん」（眉をひそめた）', '「そんな話は聞きたくない」']); learn(`${NEG_ARGS[k][0]}の話を嫌う`); }
    else { d = 1.2 * pw - rep * .6; react = pick(['「ふむ」', '「それで？」', '（黙って聞いている）']); }
    if (retort) { if (k === retort[1]) { d += 2; react += '<br><b>反論にうまく答えた！</b>'; } else { d -= .5; react += '<br>（問いには答えていない）'; } retort = null; }
    favor = Math.max(0, favor + d); pat -= 1;
    addLog(`${NEG_ARGS[k][0]}：好感 ${d >= 0 ? '+' : ''}${d.toFixed(1)}`);
    if (favor >= 10) { done = true; const q = clamp(.6 + pat * .08, .6, 1); return mgEnd(cb, { ok: true, q, learned, gift: giftUsed }, '説き伏せた！', `${K.name}「……よかろう。ただし、汚すなよ」\n忍耐が残っていたぶん、写本を丁寧に扱わせてもらえた。`); }
    if (pat <= 0) { done = true; return mgEnd(cb, { ok: false, learned, gift: giftUsed }, '追い返された', `${K.name}「もう帰ってくれ」\nわかったことは覚えておこう。次は有利に話せる。`); }
    hand = deck(); if (round >= 2 && Math.random() < .45) retort = pick(RETORT);
    show(react + (retort ? `<br><br><b class="red">${retort[0]}</b>` : ''));
  }
  hand = deck(); show(P.say + (learned.length ? '<br><small>（前に会ったときのことを覚えている）</small>' : ''));
}

// ================= 3. 翻訳パズル =================
const LEXI = {
  concepts: ['神', '存在', '原因', '運動', '光', '魂', '知', 'すべて', '第一の', 'ない', '動かす', '世界', '善', '形相'],
  'アラビア語': ['allāh', 'wujūd', 'sabab', 'ḥaraka', 'nūr', 'nafs', 'ʿilm', 'kull', 'awwal', 'lā', 'yuḥarrik', 'ʿālam', 'khayr', 'ṣūra'],
  'ギリシア語': ['theos', 'on', 'aitia', 'kinēsis', 'phōs', 'psychē', 'gnōsis', 'pan', 'prōtos', 'ouk', 'kinei', 'kosmos', 'agathon', 'eidos'],
  'ヘブライ語': ['elohim', 'metsiut', 'sibbah', 'tenuah', 'or', 'nefesh', 'daat', 'kol', 'rishon', 'lo', 'meniaḥ', 'olam', 'tov', 'tsurah'],
};
function mgTranslate(o, cb) {
  const L = LEXI[o.lang] || LEXI['ギリシア語'], C = LEXI.concepts, R = rngOf('tr' + o.f + '-' + o.i + G.p.name + (o.help ? 'h' : ''));
  const nT = 4 + (o.i >= 4 ? 1 : 0), target = shuf([...C.keys()], R).slice(0, nT);
  let examples = [];
  // 例文を作る：各例文は語の集合＋訳語の集合（順不同）。例文の積集合で一意に決まるまで足す
  // 例文に含まれない概念を候補から外すための「出ない語」情報：例文に出たが対象語でない語の意味は、その例文の訳から消える
  let guard = 0;
  while (guard++ < 400) {
    examples = []; const nEx = o.help ? 6 : 4 + (nT > 4 ? 1 : 0), slots = shuf(target.concat(target), R);
    for (let e = 0; e < nEx; e++) { const len = 3 + Math.floor(R() * 2), set = new Set(); for (let k = 0; k < 2 && slots.length; k++) set.add(slots.pop()); if (e === nEx - 1) while (slots.length) set.add(slots.pop()); for (const c of shuf([...C.keys()], R)) { if (set.size >= len) break; set.add(c); } examples.push([...set]); }
    if (examples.length && fullSolve(examples, target)) break;
  }
  function fullSolve(exs, tg) {
    const all = [...new Set(exs.flat())]; const cand = {};
    all.forEach(w => { let s = null; exs.forEach(ex => { if (ex.includes(w)) s = s ? new Set([...s].filter(c => ex.includes(c))) : new Set(ex); }); cand[w] = s; });
    let ch = true; while (ch) { ch = false; for (const w of all) if (cand[w].size === 1) { const v = [...cand[w]][0]; for (const u of all) if (u !== w && cand[u].has(v)) { cand[u].delete(v); ch = true; } } }
    return tg.every(t => cand[t] && cand[t].size === 1);
  }
  const hint = o.help ? target[Math.floor(R() * nT)] : null;
  let tries = o.help ? 3 : 2, done = false;
  const ex = examples.map(e => `<div class="trx"><div class="trf">${shuf(e, R).map(c => `<span>${L[c]}</span>`).join(' ')}</div><div class="trj">訳：${shuf(e, R).map(c => C[c]).join('・')}<small>（語順はばらばら）</small></div></div>`).join('');
  const opts = C.map((c, j) => `<option value="${j}">${c}</option>`).join('');
  const el = mgOpen(`${o.lang}の原典を訳す`, o.help ? '翻訳者が例文を多めに出してくれた' : '自分の力で', `<div class="mgtr"><div class="trL"><b>例文（訳の語順はばらばら）</b>${ex}<div class="dim">同じ語が出てくる例文を見比べ、共通する訳語を探そう。</div></div><div class="trR"><b>訳したい一文</b><div class="trt">${target.map(t => `<div class="trw"><span>${L[t]}</span><select data-t="${t}"><option value="">？</option>${opts}</select>${t === hint ? '<em>翻訳者：「これは「' + C[t] + '」だ」</em>' : ''}</div>`).join('')}</div><div class="trtry"></div><button class="btn green trgo">この訳で決める</button></div></div>`);
  const tryEl = el.querySelector('.trtry'); const upd = () => tryEl.textContent = `やり直せる回数：${tries}`; upd();
  if (hint !== null) el.querySelector(`select[data-t="${hint}"]`).value = hint;
  el.querySelector('.trgo').onclick = () => {
    if (done) return;
    const sel = [...el.querySelectorAll('select')], right = sel.filter(s => +s.value === +s.dataset.t && s.value !== '').length;
    if (right === sel.length) { done = true; const q = clamp(.6 + tries * .13, .6, 1); return mgEnd(cb, { ok: true, q }, '訳しきった！', `「${target.map(t => C[t]).join('・')}」――意味が通った。\nラテン語訳では抜け落ちていた一語が、論の要だった。`); }
    tries--; sel.forEach(s => s.classList.toggle('bad', +s.value !== +s.dataset.t || s.value === ''));
    if (tries <= 0) { done = true; return mgEnd(cb, { ok: false }, '訳しきれなかった', `${sel.length}語のうち${right}語しか合っていない。例文をもう一度見直そう。`); }
    upd(); toast(`${sel.length}語のうち${right}語が合っている。赤い所を見直そう。`);
  };
}

// ================= 4. 星の観測 =================
const CONST = [
  { name: 'オリオン', pts: [[0, 0], [3, .3], [1.2, 2], [1.6, 2.1], [2, 2.2], [.3, 4], [3, 4.2]], key: 0, star: 'ベテルギウス' },
  { name: '大熊（北斗）', pts: [[0, 0], [1.2, .2], [2.2, .6], [3, 1.3], [3.2, 2.5], [4.6, 2.6], [4.7, 1.4]], key: 3, star: 'メグレズ' },
  { name: 'カシオペヤ', pts: [[0, 0], [1, 1.2], [2, .3], [3, 1.3], [4, .2]], key: 2, star: 'ツィー' },
  { name: '獅子', pts: [[0, 2], [.6, 1], [1.4, .4], [2.2, .9], [1.6, 2.2], [4, 2.3], [3.6, 1.4]], key: 0, star: 'レグルス' },
  { name: '白鳥', pts: [[2, 0], [2, 1.4], [2, 2.8], [2, 4], [0, 1.6], [4, 1.2]], key: 0, star: 'デネブ' },
];
function mgStars(o, cb) {
  const R = Math.random, Wc = 600, Hc = 380, tg = CONST[(o.i + Math.floor(R() * 5)) % 5], others = shuf(CONST.filter(c => c !== tg)).slice(0, 2 + (o.i >= 3 ? 1 : 0));
  const stars = []; for (let i = 0; i < 140; i++) stars.push({ x: R() * Wc, y: R() * Hc, m: R() * 1.5 + .3, tw: R() * 6 });
  const place = (c, cx, cy, s, rot) => c.pts.map(([x, y], j) => { const X = (x - 2) * s, Y = (y - 2) * s; return { x: cx + X * Math.cos(rot) - Y * Math.sin(rot), y: cy + X * Math.sin(rot) + Y * Math.cos(rot), m: 2.4, key: c === tg && j === c.key, c }; });
  const spots = shuf([[130, 110], [300, 260], [470, 120], [460, 290], [150, 290]]);
  let figs = [tg, ...others].map((c, j) => place(c, spots[j][0], spots[j][1], 22 + R() * 6, (R() - .5) * 1.2)).flat();
  const clouds = [...Array(3 + o.i % 3)].map(() => ({ x: R() * Wc, y: R() * Hc * .8, r: 50 + R() * 40, v: 8 + R() * 10 }));
  let phase = 1, t = 0, done = false, miss = 0, needle = 0, nd = 1, hits = [], tgtAlt = 30 + Math.floor(R() * 40), band = 10;
  const el = mgOpen('星を観測する', `${tg.name}座の${tg.star}を探し、高度を測る`, `<div class="mgobs"><canvas width="${Wc}" height="${Hc}"></canvas><div class="mgside"><b>星図</b><canvas class="chart" width="160" height="130"></canvas><div class="obsmsg"></div></div></div>`);
  const cv = el.querySelector('canvas'), X = cv.getContext('2d'), ch = el.querySelector('.chart').getContext('2d'), msgEl = el.querySelector('.obsmsg');
  // 星図
  ch.fillStyle = '#1a1c30'; ch.fillRect(0, 0, 160, 130); ch.strokeStyle = '#8a8ab0'; ch.beginPath(); tg.pts.forEach(([x, y], j) => { const px = 20 + x * 28, py = 12 + y * 24; j ? ch.lineTo(px, py) : ch.moveTo(px, py); }); ch.stroke();
  tg.pts.forEach(([x, y], j) => { ch.fillStyle = j === tg.key ? '#ffd870' : '#e0e0ff'; ch.beginPath(); ch.arc(20 + x * 28, 12 + y * 24, j === tg.key ? 5 : 3, 0, 7); ch.fill(); });
  const setMsg = () => msgEl.innerHTML = phase === 1 ? `<p>黄色の星が<b>${tg.star}</b>。空の中から同じ形を探してクリックしよう。<br>雲に隠れることもある。向きは傾いているかもしれない。</p><p>まちがい：${miss}/3</p>` : `<p>アストロラーベの針が揺れている。<b>金色の帯</b>に入った瞬間にクリック（またはスペース）。<br>3回測る。</p><p>記録：${hits.map(h => h ? '◎' : '×').join(' ')}</p>`;
  setMsg();
  const onClick = e => {
    if (done) return; const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) * Wc / r.width, my = (e.clientY - r.top) * Hc / r.height;
    if (phase === 1) {
      if (clouds.some(c => Math.hypot(c.x - mx, c.y - my) < c.r * .8)) return toast('雲で見えない。');
      const near = figs.concat(stars).filter(s => Math.hypot(s.x - mx, s.y - my) < 12).sort((a, b) => Math.hypot(a.x - mx, a.y - my) - Math.hypot(b.x - mx, b.y - my))[0];
      if (near && near.key) { phase = 2; setMsg(); return; }
      miss++; setMsg(); if (miss >= 3) { done = true; return mgEnd(cb, { ok: false }, '見失った', '雲が厚くなり、どの星だったかわからなくなった。'); }
    } else shoot();
  };
  function shoot() {
    if (done) return; const ok = Math.abs(needle - tgtAlt) <= band / 2; hits.push(ok); band = Math.max(4, band - 2); setMsg();
    if (hits.length >= 3) { done = true; const n = hits.filter(Boolean).length; const res = { ok: n >= 2, q: clamp(.45 + n * .15 + (3 - miss) * .05, .5, 1) }; return mgEnd(cb, res, res.ok ? '観測の記録がとれた！' : '測りそこねた', res.ok ? `${tg.star}の高度は${tgtAlt}度。表の数値と${n === 3 ? 'はっきり' : 'わずかに'}ずれている！` : '針がぶれて、数値が定まらなかった。'); }
  }
  const kd = e => { if (e.key === ' ') { e.preventDefault(); e.stopImmediatePropagation(); if (phase === 2) shoot(); } };
  cv.addEventListener('click', onClick); addEventListener('keydown', kd, true);
  let raf, last = performance.now();
  MG.cleanup = () => { cancelAnimationFrame(raf); removeEventListener('keydown', kd, true); };
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    const g = X.createLinearGradient(0, 0, 0, Hc); g.addColorStop(0, '#05061a'); g.addColorStop(1, '#1a1a3a'); X.fillStyle = g; X.fillRect(0, 0, Wc, Hc);
    const rot = dt * .012, cx = Wc / 2, cy = -200;
    const spin = s => { const dx = s.x - cx, dy = s.y - cy; s.x = cx + dx * Math.cos(rot) - dy * Math.sin(rot); s.y = cy + dx * Math.sin(rot) + dy * Math.cos(rot); if (s.x > Wc + 20) s.x -= Wc + 40; };
    stars.forEach(spin); if (phase === 1) figs.forEach(spin);
    stars.concat(figs).forEach(s => { const a = .5 + .5 * Math.sin(t * 2 + (s.tw || 0)); X.fillStyle = `rgba(230,230,255,${.5 + a * .5})`; X.beginPath(); X.arc(s.x, s.y, s.m, 0, 7); X.fill(); });
    clouds.forEach(c => { c.x += c.v * dt; if (c.x - c.r > Wc) c.x = -c.r; const gg = X.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r); gg.addColorStop(0, 'rgba(70,70,90,.95)'); gg.addColorStop(1, 'rgba(40,40,60,0)'); X.fillStyle = gg; X.beginPath(); X.arc(c.x, c.y, c.r, 0, 7); X.fill(); });
    X.fillStyle = '#0a0a10'; X.beginPath(); X.moveTo(0, Hc); for (let x = 0; x <= Wc; x += 20) X.lineTo(x, Hc - 20 - Math.sin(x * .03) * 8 - (x > 420 && x < 470 ? 40 : 0)); X.lineTo(Wc, Hc); X.fill();
    if (phase === 2) {
      needle += nd * dt * (40 + hits.length * 18); if (needle > 90) { needle = 90; nd = -1; } if (needle < 0) { needle = 0; nd = 1; }
      const ox = Wc / 2, oy = Hc - 30, rr = 150;
      X.fillStyle = 'rgba(0,0,0,.6)'; X.beginPath(); X.arc(ox, oy, rr + 14, Math.PI, 0); X.fill();
      X.strokeStyle = '#c8a050'; X.lineWidth = 3; X.beginPath(); X.arc(ox, oy, rr, Math.PI, 0); X.stroke();
      const A = d => Math.PI + (d / 90) * Math.PI;
      X.strokeStyle = 'rgba(255,216,112,.8)'; X.lineWidth = 14; X.beginPath(); X.arc(ox, oy, rr - 10, A(tgtAlt - band / 2), A(tgtAlt + band / 2)); X.stroke();
      X.lineWidth = 3; X.strokeStyle = '#fff'; X.beginPath(); X.moveTo(ox, oy); X.lineTo(ox + Math.cos(A(needle)) * rr, oy + Math.sin(A(needle)) * rr); X.stroke(); X.lineWidth = 1;
      X.fillStyle = '#ffe8b0'; X.font = '14px sans-serif'; X.fillText(`${tg.star}　高度を測る`, ox - 60, oy - rr - 20);
    }
    if (!done) raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
}

// ================= 5. 光の実験（鏡で光を導く） =================
function mgMirror(o, cb) {
  const R = Math.random, GW = 10, GH = 7, TS = 52;
  let grid, src, tgt, lensC, maxM, path;
  const wantT = 3 + Math.min(3, o.i);
  for (let at = 0; at < 500; at++) {
    grid = [...Array(GH)].map(() => Array(GW).fill('.'));
    const sy = 1 + Math.floor(R() * (GH - 2)); let x = 0, y = sy, dx = 1, dy = 0, turns = 0, run = 0; path = [[0, sy]]; const seen = new Set(['0,' + sy]), mcell = new Set(); let stuck = false;
    while (true) {
      if (turns < wantT && run >= 2 && R() < .45) { const opts = shuf(dx ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]]); const ok = opts.find(([a, b]) => { const nx = x + a, ny = y + b; return nx >= 0 && ny >= 0 && nx < GW && ny < GH && !seen.has(nx + ',' + ny); }); if (ok) { [dx, dy] = ok; mcell.add(x + ',' + y); turns++; run = 0; } }
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH || seen.has(nx + ',' + ny)) { stuck = true; break; }
      x = nx; y = ny; run++; seen.add(x + ',' + y); path.push([x, y]);
      if (turns >= wantT && run >= 2 && R() < .4) break;
    }
    if (turns < wantT || mcell.has(x + ',' + y) || path.length < 8) continue;
    src = [-1, sy]; tgt = [x, y]; maxM = turns + 1;
    const free = []; for (let yy = 0; yy < GH; yy++) for (let xx = 0; xx < GW; xx++) if (!seen.has(xx + ',' + yy)) free.push([xx, yy]);
    shuf(free, R).slice(0, 10 + o.i).forEach(([xx, yy]) => grid[yy][xx] = '#');
    const mids = path.filter(([px, py]) => !mcell.has(px + ',' + py) && !(px === tgt[0] && py === tgt[1]) && px > 0); lensC = mids[Math.floor(mids.length / 2)]; break;
  }
  const mir = {}; let done = false, tries = 0;
  const el = mgOpen('光の実験', 'レンズ越しに光を的まで導く', `<div class="mgobs"><canvas width="${GW * TS}" height="${GH * TS}"></canvas><div class="mgside"><b>やり方</b><p>マスをクリックすると鏡を置く（／ → ＼ → なし）。左の窓から差しこむ光を、鏡で反射させて<b>的（◎）</b>に当てよう。</p><p><b>レンズ</b>（◇）を通すと記録の出来が上がる。</p><div class="mmsg"></div><button class="btn green mgo">この配置で記録する</button></div></div>`);
  const cv = el.querySelector('canvas'), X = cv.getContext('2d'), mm = el.querySelector('.mmsg');
  function trace() { let x = src[0], y = src[1], dx = 1, dy = 0; const pts = [[x, y]]; let lens = false, hit = false; for (let s = 0; s < 120; s++) { x += dx; y += dy; if (x < 0 || y < 0 || x >= GW || y >= GH || grid[y][x] === '#') break; pts.push([x, y]); if (lensC && x === lensC[0] && y === lensC[1]) lens = true; if (x === tgt[0] && y === tgt[1]) { hit = true; break; } const m = mir[x + ',' + y]; if (m === '/') [dx, dy] = [-dy, -dx]; else if (m === '\\') [dx, dy] = [dy, dx]; } return { pts, lens, hit }; }
  function draw() {
    X.fillStyle = '#2a2420'; X.fillRect(0, 0, cv.width, cv.height);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const px = x * TS, py = y * TS; X.fillStyle = (x + y) % 2 ? '#3a3228' : '#40372c'; X.fillRect(px, py, TS, TS); if (grid[y][x] === '#') { X.fillStyle = '#1a1612'; X.fillRect(px + 3, py + 3, TS - 6, TS - 6); X.fillStyle = '#5a4a3a'; X.fillRect(px + 8, py + 8, TS - 16, 8); } const m = mir[x + ',' + y]; if (m) { X.strokeStyle = '#d8e8ff'; X.lineWidth = 5; X.beginPath(); if (m === '/') { X.moveTo(px + 8, py + TS - 8); X.lineTo(px + TS - 8, py + 8); } else { X.moveTo(px + 8, py + 8); X.lineTo(px + TS - 8, py + TS - 8); } X.stroke(); X.lineWidth = 1; } }
    if (lensC) { const [x, y] = lensC; X.strokeStyle = '#9ad8ff'; X.lineWidth = 2; X.beginPath(); X.moveTo(x * TS + 26, y * TS + 8); X.lineTo(x * TS + 44, y * TS + 26); X.lineTo(x * TS + 26, y * TS + 44); X.lineTo(x * TS + 8, y * TS + 26); X.closePath(); X.stroke(); X.lineWidth = 1; }
    X.fillStyle = '#d04030'; X.beginPath(); X.arc(tgt[0] * TS + 26, tgt[1] * TS + 26, 18, 0, 7); X.fill(); X.fillStyle = '#f4ead2'; X.beginPath(); X.arc(tgt[0] * TS + 26, tgt[1] * TS + 26, 11, 0, 7); X.fill(); X.fillStyle = '#d04030'; X.beginPath(); X.arc(tgt[0] * TS + 26, tgt[1] * TS + 26, 5, 0, 7); X.fill();
    X.fillStyle = '#ffe890'; X.fillRect(0, src[1] * TS + 10, 6, TS - 20);
    const tr = trace(); X.strokeStyle = 'rgba(255,240,150,.9)'; X.lineWidth = 4; X.shadowColor = '#ffe890'; X.shadowBlur = 10; X.beginPath(); tr.pts.forEach(([x, y], j) => { const px = x * TS + 26, py = y * TS + 26; j ? X.lineTo(px, py) : X.moveTo(0, py); }); X.stroke(); X.shadowBlur = 0; X.lineWidth = 1;
    const n = Object.keys(mir).length; mm.innerHTML = `鏡 ${n} / ${maxM} 枚${tr.hit ? '<br><b class="ok">光が的に届いている！</b>' : ''}${tr.lens ? '<br>レンズを通っている' : ''}`;
  }
  cv.addEventListener('click', e => { if (done) return; const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) * cv.width / r.width / TS), y = Math.floor((e.clientY - r.top) * cv.height / r.height / TS); if (grid[y][x] === '#' || (x === tgt[0] && y === tgt[1])) return; const k = x + ',' + y, c = mir[k]; if (!c && Object.keys(mir).length >= maxM) return toast(`鏡は${maxM}枚までしかない。`); mir[k] = !c ? '/' : c === '/' ? '\\' : undefined; if (!mir[k]) delete mir[k]; draw(); });
  el.querySelector('.mgo').onclick = () => { if (done) return; const tr = trace(); if (!tr.hit) { tries++; if (tries >= 3) { done = true; return mgEnd(cb, { ok: false }, '日が傾いた', '光が的に届かないまま、日差しが弱くなってしまった。'); } return toast(`光が的に届いていない。（あと${3 - tries}回）`); } done = true; const q = clamp(.6 + (tr.lens ? .25 : 0) + (maxM - Object.keys(mir).length) * .05 - tries * .05, .5, 1); mgEnd(cb, { ok: true, q }, '実験に成功した！', `光は的の中心を射抜いた。${tr.lens ? '\nレンズを通した光は、書物の説く角度とはわずかに違う向きに曲がった！' : ''}`); };
  draw();
}

// ================= 6. 写本の真贋鑑定 =================
const FEAT = {
  ink: ['インク', ['褪せた茶色。鉄胆インクが年月で酸化した色だ。', 'ところどころ茶色く褪せ、紙に少し食いこんでいる。'], ['真っ黒で艶がある。……百年以上前のものにしては新しすぎる。', '黒々としたインクが、表面に乗っているだけに見える。']],
  script: ['書体', ['年記の時代によくある書体だ。崩れ方も自然。', '一人の写字生の手で、終わりに向けて少しずつ疲れが出ている。'], ['年記の時代にはまだなかった、角ばった新しい書体だ。', '字形がそろいすぎている。手本を見ながら丁寧になぞったようだ。']],
  margin: ['欄外', ['何人もの読み手の書き込み。インクも筆跡もばらばらだ。', '古い書き込みの上に、別の時代の書き込みが重なっている。'], ['書き込みはあるが、本文と同じインク・同じ筆跡だ。書き込みごと写したのか？', '欄外がまっさら。何百年も誰も読まなかった？']],
  worm: ['虫食い', ['虫食いの穴がページをまたいで、少しずつずれながらつながっている。', '穴の縁が丸く、ページを貫いて続いている。'], ['穴がページごとにばらばらで、つながっていない。針で開けた細工だ。', '穴の縁が鋭く切れている。虫ではなく刃物の跡だ。']],
  bind: ['綴じ', ['古い革の表紙。綴じ糸もくたびれている。', '最近綴じ直されている。糸は新しいが、それだけでは何とも言えない。'], ['最近綴じ直されている。糸は新しいが、それだけでは何とも言えない。', '古い革の表紙。綴じ糸もくたびれている。']],
  colo: ['奥付', ['「主の年1187年、聖ヴィクトル修道院にて写す」修道院の記録とも合う。', '写字生の名と祈りの一文。この時代の写本によくある書き方だ。'], ['「主の年1102年」とあるが、その修道院は1150年の創建だ。', '写字生の名が、別の有名な写本の奥付と一字一句同じだ。']],
};
const FKEYS = Object.keys(FEAT);
function mgAppraise(o, cb) {
  const R = Math.random, p = G.p, real = Math.floor(R() * 3);
  const books = [0, 1, 2].map(b => { const bad = b === real ? [] : shuf(['ink', 'script', 'margin', 'worm', 'colo']).slice(0, o.i >= 4 ? 1 : 1 + Math.floor(R() * 2)); const f = {}; FKEYS.forEach(k => { const isBad = bad.includes(k); f[k] = k === 'bind' ? pick(FEAT.bind[1]) : pick(FEAT[k][isBad ? 2 : 1]); }); return { f, bad, open: {}, price: Math.round(o.price * (b === real ? 1 + R() * .3 : .7 + R() * .6)), hue: ['#c8a870', '#b89a68', '#d0b480'][b] }; });
  let looks = 6 + Math.floor(p.stats.auth / 25), haggled = false, done = false;
  const el = mgOpen('写本商の店', `「${o.item}」が3冊。本物は1冊だけ`, `<div class="mgap"><div class="apL"><div class="apbooks"></div></div><div class="apR"><b>鑑定の心得</b><ul><li>古いインクは茶色く褪せる</li><li>書体は年記の時代と合うか</li><li>欄外の書き込みは何人もの手か</li><li>虫食いの穴はページをまたいでつながるか</li><li>奥付の年と場所は矛盾しないか</li><li>綴じ直し自体は本物でもよくある</li></ul><div class="aplooks"></div><div class="apseller parch">写本商「どれも由緒正しい品でございますよ。ごゆっくり」</div></div></div>`);
  const sell = el.querySelector('.apseller');
  function draw() {
    el.querySelector('.aplooks').innerHTML = `ルーペで調べられる回数：<b>${looks}</b>`;
    el.querySelector('.apbooks').innerHTML = books.map((b, j) => `<div class="apb"><div class="apcover" style="background:${b.hue}"><span>${['甲', '乙', '丙'][j]}</span></div><div class="apprice">${b.price}F</div>${FKEYS.map(k => `<button class="apf ${b.open[k] ? 'op' : ''}" data-b="${j}" data-k="${k}" ${b.open[k] || looks <= 0 ? 'disabled' : ''}><b>${FEAT[k][0]}</b>${b.open[k] ? `<span>${b.f[k]}</span>` : '<span>🔍 調べる</span>'}</button>`).join('')}<div class="apbuy"><button class="btn sm green" data-buy="${j}" ${p.money < b.price ? 'disabled' : ''}>これを買う</button>${haggled ? '' : `<button class="btn sm" data-hag="${j}">値切る</button>`}</div></div>`).join('') + `<div class="apcancel"><button class="btn sm gray">今日は買わずに帰る</button></div>`;
    el.querySelectorAll('.apf').forEach(b => b.onclick = () => { if (looks <= 0) return; books[+b.dataset.b].open[b.dataset.k] = true; looks--; if (looks === 2) sell.innerHTML = '写本商「……そろそろお決めになっては？」'; draw(); });
    el.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => buy(+b.dataset.buy));
    el.querySelectorAll('[data-hag]').forEach(b => b.onclick = () => { haggled = true; const j = +b.dataset.hag, bk = books[j], pr = clamp(.35 + p.stats.rhet / 150, .2, .85); if (chance(pr)) { bk.price = Math.round(bk.price * .7); sell.innerHTML = `写本商「……かないませんな。${['甲', '乙', '丙'][j]}は${bk.price}Fで」`; } else { books.forEach(x => x.price = Math.round(x.price * 1.1)); sell.innerHTML = '写本商「冷やかしなら帰っていただきたい」（全部の値が上がった）'; } draw(); });
    el.querySelector('.apcancel button').onclick = () => { done = true; mgClose(); cb({ cancel: true }); };
  }
  function buy(j) {
    if (done) return; done = true; const genuine = j === real, opened = Object.keys(books[j].open).length;
    const q = genuine ? clamp(.6 + looks * .05 + opened * .04, .6, 1) : .2;
    mgEnd(cb, { genuine, q, paid: books[j].price, ok: genuine }, genuine ? '本物だ！' : '……買ってしまった', genuine ? `${['甲', '乙', '丙'][j]}を${books[j].price}Fで買った。\n帰って改めて調べると、確かに古い本物だった。` : `${['甲', '乙', '丙'][j]}を${books[j].price}Fで買った。\n店を出たあとで気づいた。\n${books[j].bad.map(k => `【${FEAT[k][0]}】${books[j].f[k]}`).join('\n')}\n本物は${['甲', '乙', '丙'][real]}だった……`);
  }
  draw();
}
