// ===== 第14段階：忍び込みの作り直し（暗闇と明かり・足音と物音・ドット絵・なめらかな移動） =====
// 呼び方は前と同じ：mgStealth({ map, level, item, owner, title, kinds, disguise }, cb) → cb({ ok, how, q, seen })
mgStealth = function (o, cb) {
  const R = Math.random, p = G.p, lvl = o.level || 0;
  const M = (o.map || MANSIONS[Math.floor(R() * MANSIONS.length)]).map(r => r.split('')), H = M.length, W = M[0].length;
  const TS = 24, SC = 2, CW = W * TS, CH = H * TS;
  const place = o.map === LIB_MAP ? 'lib' : o.map === ARCH_MAP ? 'arch' : 'house';
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? '#' : M[y][x];
  const solidT = (x, y) => '#BT'.includes(at(x, y));
  const opaqueT = (x, y) => '#B'.includes(at(x, y));
  const RR = rngOf('st' + (o.owner || '') + (o.item || ''));
  // ---------- 地図の下ごしらえ ----------
  const floors = []; let ex = 1, ey = 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!solidT(x, y)) floors.push([x, y]); if (M[y][x] === 'E') { ex = x; ey = y; } }
  const shelves = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (M[y][x] === 'B') shelves.push([x, y]);
  const target = pick(shelves.filter(([x, y]) => Math.hypot(x - ex, y - ey) > 8)) || pick(shelves);
  const searched = new Map(); // 棚 → 調べた割合（1で終わり）
  const creak = new Set(); floors.forEach(([x, y]) => { if (M[y][x] === '.' && Math.hypot(x - ex, y - ey) > 2 && RR() < .1) creak.add(y * W + x); });
  // 明かり：机の上のろうそく・壁の燭台・暖炉・窓の月明かり
  const lights = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (M[y][x] === 'T' && RR() < .45 && !lights.some(l => Math.hypot(l.x - x, l.y - y) < 3)) lights.push({ x: x + .5, y: y + .35, r: 3.4, kind: 'candle', on: true, warm: 1 });
    if (M[y][x] === '#' && y < H - 1 && !solidT(x, y + 1) && RR() < .07 && !lights.some(l => Math.hypot(l.x - x, l.y - y) < 4)) lights.push({ x: x + .5, y: y + 1.05, r: 3.2, kind: 'sconce', on: true, warm: 1, wall: [x, y] });
  }
  { const hs = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (M[y][x] === '#' && !solidT(x, y + 1) && !solidT(x - 1, y + 1) && !solidT(x + 1, y + 1) && Math.hypot(x - ex, y - ey) > 5) hs.push([x, y]);
    if (place === 'house' && hs.length) { const [hx, hy] = hs[Math.floor(RR() * hs.length)]; lights.push({ x: hx + .5, y: hy + 1.2, r: 5.2, kind: 'hearth', on: true, warm: 1.4, wall: [hx, hy] }); } }
  lights.push({ x: ex + .5, y: ey + .5, r: 2.6, kind: 'moon', on: true, warm: 0 });
  // 敷物（屋敷）・石の床（図書館・記録庫）
  const rugs = []; if (place === 'house') for (let k = 0; k < 4; k++) { const [x, y] = floors[Math.floor(RR() * floors.length)]; rugs.push({ x, y, w: 2 + Math.floor(RR() * 2), h: 2, c: ['#6a1e2a', '#1e3a6a', '#3a4a1e'][k % 3] }); }
  const rugAt = (x, y) => rugs.find(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h && !solidT(x, y));
  const deco = new Map(); for (let y = 0; y < H - 1; y++) for (let x = 0; x < W; x++) if (M[y][x] === '#' && !solidT(x, y + 1) && !lights.some(l => l.wall && l.wall[0] === x && l.wall[1] === y) && RR() < .14) deco.set(y * W + x, RR() < .5 ? 'tapestry' : RR() < .5 ? 'painting' : 'cross');
  // ---------- 人 ----------
  const kindsDef = place === 'lib' ? ['司書', '見回りの修道士', '番人'] : place === 'arch' ? ['審問官', '番兵', '番兵'] : ['主人', '召使い', '見張り'];
  const lookFor = k => /主人/.test(k) ? lookOf('noble', R) : /召使/.test(k) ? lookOf('folkM', R) : /司書|審問/.test(k) ? lookOf(/審問/.test(k) ? 'inquisitor' : 'dominican', R) : /修道/.test(k) ? lookOf('franciscan', R) : lookOf('knight', R);
  const far0 = floors.filter(([x, y]) => Math.hypot(x - ex, y - ey) > 7 && !'DE'.includes(M[y][x])), far = far0.length > 6 ? far0 : floors.filter(([x, y]) => Math.hypot(x - ex, y - ey) > 5);
  const nG = Math.min(5, 2 + lvl), guards = [];
  for (let i = 0; i < nG; i++) {
    const [x, y] = pick(far), kind = o.kinds ? o.kinds[Math.min(i, o.kinds.length - 1)] : kindsDef[Math.min(i, 2)];
    guards.push({ x: x + .5, y: y + .5, fx: 1, fy: 0, path: [], wait: R() * 2, sus: 0, kind, L: lookFor(kind), lamp: /見張り|番|見回り/.test(kind) || i >= 2, spd: (1.25 + lvl * .1) * (i === nG - 1 && lvl >= 2 ? 1.25 : 1), look: 0, heard: null, anim: 0, relight: null });
  }
  let dog = null;
  if (place === 'house' && lvl >= 1) { const c = pick(far.filter(([x, y]) => Math.hypot(x - ex, y - ey) > 7)); if (c) dog = { x: c[0] + .5, y: c[1] + .5, awake: 0, bark: 0, sleepZ: 0 }; }
  const pL = Object.assign({}, playerLookSafe(), { robe: '#2a2834', cape: '#18161f', hood: '#18161f', head: 'hood', belt: '#3a2c22', carry: null });
  const pl = { x: ex + .5, y: ey + .5, fx: 0, fy: 1, item: false, still: 0, anim: 0, sneak: false, stepT: 0, srch: null };
  let peb = 3, noises = [], time = 0, maxSus = 0, done = false, msg = '窓から忍び込んだ。暗がりを選んで、書棚を探せ。', msgT = 4, flick = 0;
  const LIMIT = 220 - lvl * 15;
  // ---------- 画面 ----------
  const el = mgOpen(o.title || `夜の館 ― ${o.owner}の屋敷`, `「${o.item}」を探す`, `<div class="st2"><div class="st2c"><canvas width="${CW}" height="${CH}" style="width:${CW * SC}px;height:${CH * SC}px"></canvas><div class="st2msg"></div></div><div class="st2side">
    <div class="st2key"><b>操作</b><span><kbd>WASD</kbd><kbd>矢印</kbd>歩く（斜めもOK）</span><span><kbd>Shift</kbd>押しながら：忍び足（遅いが音がしない）</span><span><kbd>E</kbd>近くの棚を調べる・ろうそくを消す</span><span><kbd>Space</kbd>小石を投げて物音を立てる</span></div>
    <div class="st2stat"></div>
    <div class="st2tip">・明るい所は見つかりやすい。ろうそくは消せるが、気づかれることも<br>・普通に歩くと足音が広がる。<span style="color:#e8b080">きしむ床板</span>は忍び足でも鳴る<br>・カーテンの陰で止まれば隠れられる${dog ? '<br>・眠っている犬を起こすと吠える' : ''}</div>
    <button class="btn sm gray mgquit">あきらめて窓から出る</button></div></div>`);
  const cv = el.querySelector('canvas'), X = cv.getContext('2d'), stEl = el.querySelector('.st2stat'), msgEl = el.querySelector('.st2msg');
  X.imageSmoothingEnabled = false;
  el.querySelector('.mgquit').onclick = () => finish(false, 'leave');
  // 背景（動かないもの）は一度だけ描く
  const bg = document.createElement('canvas'); bg.width = CW; bg.height = CH; drawBg(bg.getContext('2d'));
  // 明かり用の小さな絵
  const lm = document.createElement('canvas'); lm.width = W * 4; lm.height = H * 4; const LX = lm.getContext('2d');
  const keys = {};
  const kd = e => { const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'e', 'w', 'a', 's', 'd', 'shift'].includes(k)) { e.preventDefault(); e.stopImmediatePropagation(); }
    if (done) return; if (!keys[k]) { if (k === ' ') throwPebble(); if (k === 'e') useE(); } keys[k] = true; };
  const ku = e => { keys[e.key.toLowerCase()] = false; if (e.key === 'Shift') keys.shift = false; };
  addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
  let raf, last = performance.now();
  MG.cleanup = () => { cancelAnimationFrame(raf); removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); };
  const say = (t, s = 2.6) => { msg = t; msgT = s; };

  // ---------- 明るさ ----------
  function los(x0, y0, x1, y1) { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d * 3); for (let i = 1; i < n; i++) { const x = Math.floor(x0 + (x1 - x0) * i / n), y = Math.floor(y0 + (y1 - y0) * i / n); if (opaqueT(x, y) && !(x === Math.floor(x1) && y === Math.floor(y1))) return false; } return true; }
  function allLights() { const L = lights.filter(l => l.on); guards.forEach(g => { if (g.lamp) L.push({ x: g.x + g.fx * .3, y: g.y + g.fy * .3, r: 3.3, warm: 1, kind: 'lamp' }); }); return L; }
  function lightAt(x, y, L = allLights()) { let v = 0; for (const l of L) { const d = Math.hypot(l.x - x, l.y - y); if (d < l.r && los(l.x, l.y, x, y)) v = Math.max(v, (1 - d / l.r) * (l.kind === 'moon' ? .6 : 1) * (l.kind === 'hearth' ? 1.1 : 1)); } return Math.min(1, v); }
  const hidden = () => at(Math.floor(pl.x), Math.floor(pl.y)) === 'S' && pl.still > .3;

  // ---------- 行動 ----------
  function nearShelf() { const tx = Math.floor(pl.x), ty = Math.floor(pl.y); let best = null, bd = 9; for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = tx + dx, y = ty + dy; if (at(x, y) !== 'B') continue; const d = Math.hypot(x + .5 - pl.x, y + .5 - pl.y) + (dx * pl.fx + dy * pl.fy > 0 ? -.3 : 0) + ((searched.get(y * W + x) || 0) >= 1 ? 2 : 0); if (d < bd && d < 1.45) { bd = d; best = [x, y]; } } return best; }
  function nearCandle() { return lights.find(l => l.on && l.kind === 'candle' && Math.hypot(l.x - pl.x, l.y - pl.y) < 1.35); }
  function useE() {
    if (pl.item) return say('もう写本はある。窓へ戻れ！');
    const s = nearShelf(), c = nearCandle();
    if (s) { const k = s[1] * W + s[0]; if ((searched.get(k) || 0) >= 1) return say('この棚はもう調べた。'); pl.srch = s; say('棚を調べている……（動くと中断）', 1.5); return; }
    if (c) { c.on = false; c.out = time; say('ろうそくの火をそっと指で消した。'); return; }
    say('近くに調べられる棚がない。');
  }
  function throwPebble() {
    if (peb <= 0) return say('小石がもうない。');
    let x = pl.x, y = pl.y; for (let i = 0; i < 12; i++) { const nx = x + pl.fx * .5, ny = y + pl.fy * .5; if (solidT(Math.floor(nx), Math.floor(ny))) break; x = nx; y = ny; }
    peb--; noise(x, y, 6, 'pebble'); say('カツン……！ 小石が床を転がった。');
  }
  function noise(x, y, r, kind) {
    noises.push({ x, y, r, t: 0, kind });
    guards.forEach(g => { const d = Math.hypot(g.x - x, g.y - y); if (d < r && g.sus < .9) { g.heard = { x, y }; g.path = bfs(Math.floor(g.x), Math.floor(g.y), Math.floor(x), Math.floor(y)); g.wait = 0; g.look = 0; if (kind !== 'pebble') g.sus = Math.min(.85, g.sus + .12); } });
    if (dog && !dog.awake && Math.hypot(dog.x - x, dog.y - y) < r * .9 && kind !== 'bark') wakeDog();
  }
  function wakeDog() { if (!dog || dog.awake > 0) return; dog.awake = 6; dog.bark = 0; say('犬が目を覚まして吠えだした！', 3); }
  function bfs(sx, sy, tx, ty) { const prev = new Map(), k = (x, y) => y * W + x, q = [[sx, sy]]; prev.set(k(sx, sy), null); while (q.length) { const [x, y] = q.shift(); if (x === tx && y === ty) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (solidT(nx, ny) || prev.has(k(nx, ny))) continue; prev.set(k(nx, ny), [x, y]); q.push([nx, ny]); } } if (!prev.has(k(tx, ty))) return []; const path = []; let c = [tx, ty]; while (c && !(c[0] === sx && c[1] === sy)) { path.unshift([c[0] + .5, c[1] + .5]); c = prev.get(k(c[0], c[1])); } return path; }
  function move(ob, dx, dy, r = .3) {
    const nx = ob.x + dx, ny = ob.y + dy, hit = (x, y) => solidT(Math.floor(x - r), Math.floor(y - r)) || solidT(Math.floor(x + r), Math.floor(y - r)) || solidT(Math.floor(x - r), Math.floor(y + r)) || solidT(Math.floor(x + r), Math.floor(y + r));
    if (!hit(nx, ob.y)) ob.x = nx; if (!hit(ob.x, ny)) ob.y = ny;
  }
  function sees(g, Lall) {
    const dx = pl.x - g.x, dy = pl.y - g.y, d = Math.hypot(dx, dy); if (d < .5) return 2;
    const lit = lightAt(pl.x, pl.y, Lall), range = 1.8 + lit * 5.4 + (g.lamp ? .6 : 0);
    if (d > range) return 0;
    const f = Math.hypot(g.fx, g.fy) || 1; if ((dx * g.fx + dy * g.fy) / (d * f) < Math.cos(.9)) return d < 1.1 ? .8 : 0;
    if (!los(g.x, g.y, pl.x, pl.y)) return 0;
    if (hidden() && d > 1.3) return 0;
    return (1.4 - d / range) * (.35 + lit) * (pl.sneak ? .8 : 1);
  }
  function finish(ok, how, extra = {}) {
    if (done) return; done = true;
    const seen = maxSus > .55, q = clamp(.95 - maxSus * .3 - time / LIMIT * .2, .45, 1);
    const res = { ok, how, q, seen, ...extra };
    const T = { ok: ['写本を持ち出した！', `「${o.item}」を抱え、窓から夜の闇へ。\n${seen ? '危うく見つかるところだった。' : '誰にも気づかれなかった。'}`], leave: ['何も取らずに抜け出した', '今夜はあきらめた。また日を改めよう。'], talk: ['言い訳でその場を切り抜けた', '「道に迷った学者でして……」なんとか追い出されるだけで済んだ。'], run: ['走って逃げた', '闇にまぎれて逃げきった。顔は見られたかもしれない。'], caught: ['捕まった', '取り押さえられ、突き出された……。'] };
    const [a, b] = T[ok ? 'ok' : how] || T.leave; mgEnd(cb, res, a, b);
  }
  function caught(g) {
    done = true; MG.cleanup(); draw();
    const prT = clamp(.25 + p.stats.rhet / 140 - lvl * .05, .1, .85), prR = clamp(.35 + p.stats.obs / 200 + (pl.item ? -.1 : 0), .15, .8);
    const box = document.createElement('div'); box.className = 'mgres ng';
    box.innerHTML = `<b>「誰だ！」 ― ${g.kind}に見つかった</b><p>どうする？</p><div class="mgch"><button class="btn" data-k="talk">言い訳をする（成功${Math.round(prT * 100)}%）${pl.item ? '・写本は置いていく' : ''}</button><button class="btn" data-k="run">走って逃げる（成功${Math.round(prR * 100)}%）</button><button class="btn gray" data-k="give">観念する</button></div>`;
    el.querySelector('.mgbody').appendChild(box);
    box.querySelectorAll('button').forEach(b => b.onclick = () => { box.remove(); done = false; const k = b.dataset.k;
      if (k === 'talk') return finish(false, chance(prT) ? 'talk' : 'caught');
      if (k === 'run') { if (chance(prR)) return pl.item ? (maxSus = 1, finish(true, 'ok', { seen: true })) : finish(false, 'run'); return finish(false, 'caught'); }
      finish(false, 'caught'); });
  }

  // ---------- 1コマ ----------
  function step(dt) {
    if (done) return;
    time += dt; flick += dt; if (msgT > 0) msgT -= dt;
    noises.forEach(n => n.t += dt); noises = noises.filter(n => n.t < 1);
    if (time > LIMIT) { say('東の空が白んできた……'); return finish(false, pl.item ? 'run' : 'leave'); }
    // 自分
    let mx = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0), my = (keys.arrowdown || keys.s ? 1 : 0) - (keys.arrowup || keys.w ? 1 : 0);
    pl.sneak = !!keys.shift;
    if (mx || my) {
      const n = Math.hypot(mx, my); mx /= n; my /= n; pl.fx = mx; pl.fy = my;
      const sp = pl.sneak ? 1.55 : 3.1; const ox = pl.x, oy = pl.y; move(pl, mx * sp * dt, my * sp * dt);
      const moved = Math.hypot(pl.x - ox, pl.y - oy) > .001;
      if (moved) { pl.still = 0; pl.anim += dt * (pl.sneak ? 5 : 9); if (pl.srch) { pl.srch = null; say('調べるのを中断した。', 1.2); }
        pl.stepT -= dt; if (pl.stepT <= 0) { pl.stepT = pl.sneak ? .55 : .34; const cr = creak.has(Math.floor(pl.y) * W + Math.floor(pl.x));
          if (cr) { noise(pl.x, pl.y, pl.sneak ? 2.8 : 4.2, 'creak'); say('ギシッ……床板がきしんだ！', 1.4); } else if (!pl.sneak) noise(pl.x, pl.y, 2.3, 'step'); } }
    } else { pl.still += dt; pl.anim = 0; }
    if (pl.srch) {
      const k = pl.srch[1] * W + pl.srch[0], v = (searched.get(k) || 0) + dt / 1.6; searched.set(k, Math.min(1, v)); pl.still = 0;
      if (v >= 1) { const [sx, sy] = pl.srch; pl.srch = null;
        if (sx === target[0] && sy === target[1]) { pl.item = true; say(`あった！「${o.item}」だ。窓へ戻れ！`, 4); }
        else say(pick(place === 'arch' ? ['異端審問の古い調書ばかりだ。', '帳簿しかない。', '封印された箱……空だ。'] : ['ここは祈祷書ばかりだ。', '帳簿しかない。', '空の箱だ……', 'ここにはない。', '詩篇集だ。違う。'])); }
    }
    if (pl.item && Math.floor(pl.x) === ex && Math.floor(pl.y) === ey) return finish(true, 'ok');
    const Lall = allLights();
    // 犬
    if (dog) {
      if (dog.awake > 0) { dog.awake -= dt; dog.bark -= dt; if (dog.bark <= 0) { dog.bark = .9; noises.push({ x: dog.x, y: dog.y, r: 9, t: 0, kind: 'bark' }); guards.forEach(g => { if (Math.hypot(g.x - dog.x, g.y - dog.y) < 11 && g.sus < .9) { g.heard = { x: dog.x, y: dog.y }; g.path = bfs(Math.floor(g.x), Math.floor(g.y), Math.floor(dog.x), Math.floor(dog.y)); g.sus = Math.min(.7, g.sus + .05); } }); } if (dog.awake <= 0) say('犬はまた丸くなって眠った。', 2); }
      else { dog.sleepZ += dt; const d = Math.hypot(dog.x - pl.x, dog.y - pl.y); if (d < (pl.sneak ? .9 : 1.6)) wakeDog(); }
    }
    // 見張り
    for (const g of guards) {
      if (g.path.length) {
        const [tx, ty] = g.path[0], dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy), sp = g.spd * (g.sus > .45 ? 1.6 : g.heard ? 1.25 : 1) * dt;
        if (d <= sp) { g.x = tx; g.y = ty; g.path.shift(); } else { g.x += dx / d * sp; g.y += dy / d * sp; g.fx = dx / d; g.fy = dy / d; }
        g.anim += dt * 7;
        if (!g.path.length && g.heard) { g.heard = null; g.look = 2.2; g.wait = 2.5; }
      } else {
        g.anim = 0;
        if (g.look > 0) { g.look -= dt; const a = Math.atan2(g.fy, g.fx) + dt * 2.2; g.fx = Math.cos(a); g.fy = Math.sin(a); }
        else if ((g.wait -= dt) <= 0) {
          const t = g.sus > .45 ? [Math.floor(pl.x), Math.floor(pl.y)] : pick(floors);
          g.path = bfs(Math.floor(g.x), Math.floor(g.y), t[0], t[1]).slice(0, g.sus > .45 ? 3 : 16); g.wait = 1.2 + R() * 2.5;
          if (!g.path.length) g.look = 1.5;
        }
      }
      // 消えたろうそくに気づく
      for (const l of lights) if (l.kind === 'candle' && !l.on && Math.hypot(l.x - g.x, l.y - g.y) < 2.2 && los(g.x, g.y, l.x, l.y) && time - l.out > 2) { l.on = true; g.sus = Math.min(.8, g.sus + .3); g.look = 2.5; g.path = []; say(`${g.kind}「……火が消えている？ 誰かいるのか」`, 3); }
      const s = sees(g, Lall);
      if (s > 0 && time > 3) { g.sus += dt * s * .62 * (1 + lvl * .15) * (pl.item ? 1.2 : 1) * (o.disguise ? .6 : 1); if (g.sus > .45 && (!g.path.length || g.heard)) { g.heard = null; g.path = bfs(Math.floor(g.x), Math.floor(g.y), Math.floor(pl.x), Math.floor(pl.y)).slice(0, 3); } }
      else g.sus = Math.max(0, g.sus - dt * .2);
      maxSus = Math.max(maxSus, Math.min(1, g.sus));
      if (g.sus >= 1 || Math.hypot(g.x - pl.x, g.y - pl.y) < .45) return caught(g);
    }
  }

  // ---------- 背景のドット絵 ----------
  function drawBg(B) {
    const r = rngOf('stbg' + place + W + H + (o.owner || ''));
    const px = (x, y, w, h, c) => { B.fillStyle = c; B.fillRect(x, y, w, h); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = M[y][x], X0 = x * TS, Y0 = y * TS;
      if (c === '#') {
        const face = y < H - 1 && !solidT(x, y + 1) && at(x, y + 1) !== '#';
        if (face || (y < H - 1 && at(x, y + 1) !== '#')) {
          // 正面の壁：石積み
          px(X0, Y0, TS, TS, place === 'house' ? '#5a4a3e' : '#4e4a52');
          for (let k = 0; k < 4; k++) { const yy = Y0 + 4 + k * 5; px(X0, yy, TS, 1, 'rgba(0,0,0,.35)'); for (let xx = (k % 2) * 6; xx < TS; xx += 12) px(X0 + xx, yy - 5, 1, 5, 'rgba(0,0,0,.3)'); px(X0, yy + 1, TS, 1, 'rgba(255,255,255,.06)'); }
          px(X0, Y0, TS, 3, '#2a2228'); px(X0, Y0 + TS - 3, TS, 3, '#3a2a20');
          const dk = deco.get(y * W + x);
          if (dk === 'tapestry') { px(X0 + 5, Y0 + 3, 14, 17, '#7a1e26'); px(X0 + 5, Y0 + 3, 14, 2, '#c8a040'); px(X0 + 8, Y0 + 8, 8, 8, '#c8a040'); px(X0 + 10, Y0 + 10, 4, 4, '#7a1e26'); for (let k = 0; k < 4; k++) px(X0 + 6 + k * 4, Y0 + 20, 1, 2, '#c8a040'); }
          if (dk === 'painting') { px(X0 + 4, Y0 + 5, 16, 12, '#8a6a20'); px(X0 + 6, Y0 + 7, 12, 8, '#2a3a2a'); px(X0 + 9, Y0 + 9, 4, 5, '#c8a080'); px(X0 + 14, Y0 + 11, 3, 3, '#4a6a8a'); }
          if (dk === 'cross') { px(X0 + 11, Y0 + 5, 2, 12, '#c8a040'); px(X0 + 7, Y0 + 9, 10, 2, '#c8a040'); }
        } else { px(X0, Y0, TS, TS, '#17131c'); if (r() < .3) px(X0 + Math.floor(r() * 20), Y0 + Math.floor(r() * 20), 2, 2, '#1f1a26'); }
        continue;
      }
      // 床
      const rug = rugAt(x, y);
      if (place === 'house') { px(X0, Y0, TS, TS, '#5a3e26'); for (let k = 0; k < 4; k++) { const yy = Y0 + k * 6; px(X0, yy, TS, 1, '#3e2a18'); px(X0 + ((x * 7 + k * 11) % 20), yy + 1, 1, 5, '#3e2a18'); px(X0 + 2, yy + 3, 6, 1, 'rgba(255,220,170,.06)'); } }
      else { px(X0, Y0, TS, TS, '#4a4640'); px(X0, Y0, TS, 1, '#34312c'); px(X0, Y0, 1, TS, '#34312c'); px(X0 + 12, Y0 + 12, 12, 1, '#3c3934'); px(X0 + 12, Y0 + 1, 1, 11, '#3c3934'); if (r() < .3) px(X0 + 4 + Math.floor(r() * 14), Y0 + 4 + Math.floor(r() * 14), 3, 1, '#57524a'); }
      if (rug) { px(X0, Y0, TS, TS, rug.c); px(X0, Y0 + 2, TS, 1, '#c8a040'); px(X0, Y0 + TS - 3, TS, 1, '#c8a040'); if ((x + y) % 2) px(X0 + 9, Y0 + 9, 6, 6, 'rgba(200,160,64,.5)'); }
      if (creak.has(y * W + x) && !rug) { px(X0 + 3, Y0 + 9, 17, 1, '#24180c'); px(X0 + 6, Y0 + 10, 9, 1, '#6a4a2a'); px(X0 + 19, Y0 + 7, 2, 2, '#24180c'); }
      if (c === 'D') { px(X0, Y0, 3, TS, '#3a2614'); px(X0 + TS - 3, Y0, 3, TS, '#3a2614'); px(X0 + 3, Y0 + TS - 4, TS - 6, 4, '#2a1c10'); px(X0 + 3, Y0, 5, TS - 4, '#6a4626'); px(X0 + 4, Y0 + 10, 2, 2, '#c8a040'); }
      if (c === 'E') { px(X0 + 3, Y0, TS - 6, 8, '#1c2a4a'); px(X0 + 4, Y0 + 1, TS - 8, 6, '#3a5a8a'); px(X0 + 11, Y0, 2, 8, '#2a1a10'); px(X0 + 3, Y0 + 8, TS - 6, 2, '#6a4a2a'); px(X0 + 4, Y0 + 12, TS - 8, TS - 14, 'rgba(160,190,255,.18)'); }
      if (c === 'S') { for (let k = 0; k < 5; k++) { px(X0 + 1 + k * 5, Y0 + 1, 4, TS - 2, k % 2 ? '#4a1420' : '#661c2a'); px(X0 + 2 + k * 5, Y0 + 1, 1, TS - 2, 'rgba(255,255,255,.08)'); } px(X0, Y0, TS, 2, '#c8a040'); px(X0 + 1, Y0 + TS - 3, TS - 2, 2, '#30101a'); }
      if (c === 'T') { px(X0 + 1, Y0 + 4, TS - 2, 13, '#7a5230'); px(X0 + 1, Y0 + 4, TS - 2, 3, '#9a6e40'); px(X0 + 1, Y0 + 17, TS - 2, 2, '#4a2e18'); px(X0 + 2, Y0 + 19, 2, 4, '#4a2e18'); px(X0 + TS - 4, Y0 + 19, 2, 4, '#4a2e18');
        if (r() < .6) { px(X0 + 4, Y0 + 8, 8, 6, '#efe4c8'); px(X0 + 5, Y0 + 9, 6, 1, '#8a7a6a'); px(X0 + 5, Y0 + 11, 5, 1, '#8a7a6a'); } if (r() < .5) { px(X0 + 15, Y0 + 9, 3, 3, '#1a1a22'); px(X0 + 17, Y0 + 6, 1, 4, '#e8e0d0'); } }
      if (c === 'B') { px(X0, Y0 - 4, TS, TS + 4, '#3a2412'); px(X0 + 1, Y0 - 3, TS - 2, TS + 2, '#4e3018');
        for (let s = 0; s < 3; s++) { const sy = Y0 - 2 + s * 8; px(X0 + 2, sy + 7, TS - 4, 1, '#2a180a'); let bx = X0 + 2; while (bx < X0 + TS - 3) { const bw = 2 + Math.floor(r() * 2), bh = 5 + Math.floor(r() * 2); px(bx, sy + 7 - bh, bw, bh, ['#7a2a1e', '#2a4a7a', '#3a6a3a', '#8a6a2a', '#5a2a6a', '#6a5a4a', '#2a2a2a'][Math.floor(r() * 7)]); if (r() < .3) px(bx, sy + 7 - bh + 1, bw, 1, '#c8a040'); bx += bw + (r() < .15 ? 2 : 0); } } }
    }
  }

  // ---------- 描く ----------
  function draw() {
    X.drawImage(bg, 0, 0);
    // 調べた棚の印・さがし中のゲージ
    searched.forEach((v, k) => { const x = (k % W) * TS, y = Math.floor(k / W) * TS; if (v >= 1) { X.fillStyle = 'rgba(0,0,0,.45)'; X.fillRect(x + 1, y - 3, TS - 2, TS + 2); X.fillStyle = '#efe4c8'; X.fillRect(x + 4, y + TS - 5, 7, 4); X.fillRect(x + 13, y + TS - 6, 6, 5); } });
    // 明かりの道具（ろうそく・暖炉）
    lights.forEach(l => {
      const x = l.x * TS, y = l.y * TS, fl = Math.sin(flick * 13 + l.x * 7) > 0 ? 1 : 0;
      if (l.kind === 'candle') { X.fillStyle = '#e8e0c8'; X.fillRect(x - 1, y - 2, 3, 6); if (l.on) { X.fillStyle = '#ffd860'; X.fillRect(x - 1, y - 5 - fl, 3, 3); X.fillStyle = '#fff6c0'; X.fillRect(x, y - 4 - fl, 1, 1); } else { X.fillStyle = 'rgba(200,200,200,.5)'; X.fillRect(x, y - 6 - (flick * 4 % 4), 1, 2); } }
      if (l.kind === 'sconce') { X.fillStyle = '#8a6a30'; X.fillRect(x - 3, y - 10, 6, 2); X.fillStyle = '#e8e0c8'; X.fillRect(x - 1, y - 14, 2, 4); X.fillStyle = '#ffd860'; X.fillRect(x - 1, y - 17 - fl, 2, 3); }
      if (l.kind === 'hearth') { const hx = l.wall[0] * TS, hy = l.wall[1] * TS; X.fillStyle = '#6a625a'; X.fillRect(hx - 2, hy + 4, TS + 4, TS - 4); X.fillStyle = '#1a1410'; X.fillRect(hx + 3, hy + 9, TS - 6, TS - 9); X.fillStyle = fl ? '#ff9a30' : '#ffc040'; X.fillRect(hx + 6, hy + 15 - fl, TS - 12, 6 + fl); X.fillStyle = '#ffe080'; X.fillRect(hx + 9, hy + 17, TS - 18, 3); X.fillStyle = '#4a2a14'; X.fillRect(hx + 5, hy + TS - 3, TS - 10, 2); }
    });
    // 物音の輪
    noises.forEach(n => { X.strokeStyle = n.kind === 'bark' ? `rgba(255,120,80,${1 - n.t})` : n.kind === 'creak' ? `rgba(255,190,120,${1 - n.t})` : `rgba(255,255,255,${(1 - n.t) * .7})`; X.lineWidth = 1; X.beginPath(); X.arc(n.x * TS, n.y * TS, n.r * TS * Math.min(1, n.t * 2.2), 0, 7); X.stroke(); });
    // 人と犬（奥から順に）
    const ents = guards.map(g => ({ y: g.y, f: () => drawPerson(g.x, g.y, g.L, g.fx, g.fy, g.anim, 1, g) }));
    ents.push({ y: pl.y, f: () => drawPerson(pl.x, pl.y, pL, pl.fx, pl.fy, pl.anim, hidden() ? .45 : 1, null) });
    if (dog) ents.push({ y: dog.y, f: () => { const s = dogSprite(dog.awake > 0 ? Math.floor(flick * 6) % 2 : 0); X.drawImage(s, Math.round(dog.x * TS - 8), Math.round(dog.y * TS - 8)); if (dog.awake <= 0) { X.fillStyle = 'rgba(220,220,255,.8)'; X.font = '8px sans-serif'; X.fillText('z', dog.x * TS + 6, dog.y * TS - 8 - (dog.sleepZ * 6 % 8)); } else { X.fillStyle = '#ff7a5a'; X.font = 'bold 9px sans-serif'; X.fillText('ワン!', dog.x * TS - 10, dog.y * TS - 12); } } });
    ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
    // 暗闇（小さい明るさの絵を、なめらかに引き伸ばす）
    const Lall = allLights();
    const img = LX.createImageData(lm.width, lm.height);
    for (let y = 0; y < lm.height; y++) for (let x = 0; x < lm.width; x++) {
      const wx = (x + .5) / 4, wy = (y + .5) / 4; let v = lightAt(wx, wy, Lall), warm = v;
      const pd = Math.hypot(wx - pl.x, wy - pl.y); const eye = pd < 2.6 && los(pl.x, pl.y, wx, wy) ? (1 - pd / 2.6) * .42 : 0; v = Math.max(v, eye, .12);
      const i = (y * lm.width + x) * 4; img.data[i] = 6 + warm * 40; img.data[i + 1] = 6 + warm * 20; img.data[i + 2] = 18; img.data[i + 3] = Math.round((1 - v) * 235);
    }
    LX.putImageData(img, 0, 0);
    X.save(); X.imageSmoothingEnabled = true; X.drawImage(lm, 0, 0, CW, CH); X.restore(); X.imageSmoothingEnabled = false;
    // 明かりのぬくもり
    X.save(); X.globalCompositeOperation = 'lighter';
    Lall.forEach(l => { const g = X.createRadialGradient(l.x * TS, l.y * TS, 0, l.x * TS, l.y * TS, l.r * TS * .8); const a = (l.kind === 'moon' ? .1 : .16) * (1 + Math.sin(flick * 9 + l.x) * .08); g.addColorStop(0, l.kind === 'moon' ? `rgba(120,150,255,${a})` : `rgba(255,170,70,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); X.fillStyle = g; X.beginPath(); X.arc(l.x * TS, l.y * TS, l.r * TS, 0, 7); X.fill(); });
    X.restore();
    // 見張りの視界（うっすら）と疑いの印
    guards.forEach(g => {
      const a0 = Math.atan2(g.fy, g.fx), cx = g.x * TS, cy = g.y * TS;
      X.fillStyle = g.sus > .45 ? 'rgba(255,80,60,.14)' : 'rgba(255,230,150,.07)'; X.beginPath(); X.moveTo(cx, cy);
      for (let i = 0; i <= 18; i++) { const a = a0 - .9 + 1.8 * i / 18; let d = 0; while (d < 4.5) { d += .25; if (opaqueT(Math.floor(g.x + Math.cos(a) * d), Math.floor(g.y + Math.sin(a) * d))) break; } X.lineTo(cx + Math.cos(a) * d * TS, cy + Math.sin(a) * d * TS); }
      X.closePath(); X.fill();
      if (g.sus > .15 || g.heard) { const big = g.sus > .6; X.fillStyle = 'rgba(0,0,0,.6)'; X.fillRect(cx - 9, cy - 40, 18, 4); X.fillStyle = big ? '#ff4a3a' : '#ffd060'; X.fillRect(cx - 9, cy - 40, 18 * Math.min(1, g.sus), 4); X.font = 'bold 13px sans-serif'; X.textAlign = 'center'; X.fillText(big ? '!' : '?', cx, cy - 43); X.textAlign = 'left'; }
    });
    // 自分の上の手がかり表示
    const ns = !pl.item && !pl.srch && nearShelf(), nc = !pl.item && !ns && nearCandle();
    if (pl.srch) { const v = searched.get(pl.srch[1] * W + pl.srch[0]) || 0, x = pl.x * TS, y = pl.y * TS; X.fillStyle = 'rgba(0,0,0,.7)'; X.fillRect(x - 14, y - 44, 28, 5); X.fillStyle = '#ffd870'; X.fillRect(x - 14, y - 44, 28 * v, 5); }
    if (ns && (searched.get(ns[1] * W + ns[0]) || 0) < 1) bubble(ns[0] * TS + TS / 2, ns[1] * TS - 6, 'E 調べる');
    if (nc) bubble(nc.x * TS, nc.y * TS - 10, 'E 火を消す');
    if (pl.item) { const x = ex * TS + TS / 2, y = ey * TS + TS / 2; X.strokeStyle = `rgba(255,216,112,${.5 + Math.sin(flick * 6) * .4})`; X.lineWidth = 2; X.strokeRect(x - 12, y - 12, 24, 24); bubble(x, y - 16, '窓へ'); }
    msgEl.textContent = msgT > 0 ? msg : ''; msgEl.style.opacity = msgT > 0 ? 1 : 0;
    // 横の欄
    const lit = lightAt(pl.x, pl.y, Lall), left = Math.max(0, LIMIT - time), lv = Math.round(lit * 5);
    stEl.innerHTML = `<div class="st2r"><label>夜明けまで</label><b>${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}</b></div>
      <div class="st2r"><label>自分の明るさ</label><span class="st2m ${lv >= 3 ? 'hi' : lv >= 1 ? 'mid' : ''}">${[0, 1, 2, 3, 4].map(k => `<i class="${k < lv ? 'on' : ''}"></i>`).join('')}</span></div>
      <div class="st2r"><label>足音</label><b class="${pl.sneak ? 'ok' : ''}">${hidden() ? '隠れている' : pl.sneak ? '忍び足（静か）' : '普通（聞こえる）'}</b></div>
      <div class="st2r"><label>小石</label><b>${'●'.repeat(peb)}${'○'.repeat(3 - peb)}</b></div>
      <div class="st2r"><label>写本</label><b class="${pl.item ? 'ok' : ''}">${pl.item ? '手に入れた！ 窓へ' : `探している（棚 ${[...searched.values()].filter(v => v >= 1).length}/${shelves.length}）`}</b></div>
      <div class="st2r"><label>見つかりそう</label><span class="st2m danger">${[0, 1, 2, 3, 4].map(k => `<i class="${k < Math.ceil(Math.max(...guards.map(g => g.sus)) * 5) ? 'on' : ''}"></i>`).join('')}</span></div>`;
  }
  function bubble(x, y, t) { X.font = 'bold 9px sans-serif'; const w = X.measureText(t).width + 8; X.fillStyle = 'rgba(20,16,10,.85)'; X.fillRect(x - w / 2, y - 12, w, 12); X.strokeStyle = '#ffd870'; X.lineWidth = 1; X.strokeRect(x - w / 2 + .5, y - 11.5, w - 1, 11); X.fillStyle = '#ffe9a8'; X.textAlign = 'center'; X.fillText(t, x, y - 3); X.textAlign = 'left'; }
  function drawPerson(x, y, L, fx, fy, anim, alpha, g) {
    const dir = Math.abs(fx) > Math.abs(fy) ? (fx > 0 ? 'right' : 'left') : fy < 0 ? 'up' : 'down';
    const fr = anim ? [0, 1, 0, 2][Math.floor(anim) % 4] : 0;
    X.save(); X.globalAlpha = alpha; drawChar(X, x * TS, y * TS + 8, L, dir, fr); X.restore();
    if (g && g.lamp) { const lx = x * TS + (dir === 'left' ? -8 : dir === 'right' ? 8 : 6), ly = y * TS - 6; X.fillStyle = '#4a3a20'; X.fillRect(lx - 2, ly - 3, 5, 6); X.fillStyle = Math.sin(flick * 11) > 0 ? '#ffd860' : '#ffc040'; X.fillRect(lx - 1, ly - 2, 3, 4); }
  }
  function loop(t) { const dt = Math.min(.05, (t - last) / 1000); last = t; step(dt); if (!done) draw(); if (!done) raf = requestAnimationFrame(loop); }
  MG.st = { pl, guards, searched, target, M, ex, ey, nearShelf, lights, get time() { return time; } };
  draw(); raf = requestAnimationFrame(loop);
};
