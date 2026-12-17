// 画面の進行：題、あそびかた、野原、魔王戦、終わり。数字の見せ方もここ
(function () {
'use strict';
const C = CORE, F = FIELD, W = WORLD, G = GFX, $ = s => document.querySelector(s), q = new URLSearchParams(location.search), KEY = 'maou24:v1', S = C.SEASONS;
const ui = $('#ui'), num = $('#num'), nc = num.getContext('2d'), GM = window.GAME = { scene: 'load', t: 0, time: 0, maxDmg: 0 }; let back = null, h, f, b, speed = 1, dead = false;
const TY = { blade: '斬', fire: '火', ice: '氷', curse: '呪' }, SN = ['春', '夏', '秋', '冬'], FULL = n => Math.floor(n).toLocaleString('en-US'), num2 = n => { if (n < 1e8) return FULL(n); let i = 0, x = n; while (x >= 1e4 && i < 5) { x /= 1e4; i++; } return (x < 10 ? Math.floor(x * 100) / 100 : x < 100 ? Math.floor(x * 10) / 10 : FULL(x)) + ['', '万', '億', '兆', '京', '垓'][i]; };
const el = (html, parent) => { const d = document.createElement('div'); d.innerHTML = html.trim(); const e = d.firstChild; (parent || ui).appendChild(e); return e; };
const spr = (sheet, name, s) => { const A = ART[sheet], r = A.f[name]; return `<span class="px" style="width:${r[2] * s}px;height:${r[3] * s}px;background-image:url(${sheet === 'x' ? '' : `art/${sheet}.png`});background-size:${A.w * s}px ${A.h * s}px;background-position:-${r[0] * s}px -${r[1] * s}px"></span>`; };
// ---- 時計に合わせて待つ ----
let waits = []; const wait = s => new Promise(ok => waits.push({ s, ok }));
// ---- 数字 ----
const N = []; const FONT = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';
const pop = o => { if (N.length > 70) N.splice(0, 10); N.push(Object.assign({ t: 0, life: .9, size: 26, col: '#fff', edge: '#1a1420', vy: -46, x: 0, y: 0 }, o)); };
function drawNums(dt) {
  const d = num.width / G.w; nc.setTransform(d, 0, 0, d, 0, 0); nc.clearRect(0, 0, G.w, G.h); nc.textAlign = 'center'; nc.textBaseline = 'middle'; nc.lineJoin = 'round';
  if (GM.scene === 'field') for (const e of f.foes) if (e.hp < e.max || e.ring === 3) { const g = F.ground(e.x, e.z), [x, y] = W.project(e.x, g + [1.1, 1.5, 2.5, 4.3][e.ring], e.z); if (x < -60 || x > G.w + 60 || y < 0 || y > G.h) continue; const w = [34, 42, 54, 110][e.ring]; nc.fillStyle = '#14121ccc'; nc.fillRect(x - w / 2 - 2, y - 2, w + 4, 8); nc.fillStyle = e.ring === 3 ? '#ffb43a' : '#e8505a'; nc.fillRect(x - w / 2, y, w * Math.max(0, e.hp / e.max), 4); if (e.ring === 3) { nc.font = `600 16px ${FONT}`; nc.lineWidth = 4; nc.strokeStyle = '#14121c'; nc.strokeText(`${e.name} Lv${e.lv}`, x, y - 14); nc.fillStyle = '#fff'; nc.fillText(`${e.name} Lv${e.lv}`, x, y - 14); } }
  for (let i = N.length - 1; i >= 0; i--) { const n = N[i]; n.t += dt; if (n.t > n.life) { N.splice(i, 1); continue; } if (n.t < 0) continue; let x = n.x, y = n.y; if (n.w) { const p = W.project(...n.w); x = p[0]; y = p[1]; } const k = n.t / n.life;
    if (n.slam) { drawSlam(n, x, y, k); continue; }
    y += n.vy * (1 - Math.pow(1 - Math.min(1, n.t * 1.6), 2)); const s = n.size * (n.t < .12 ? 1.75 - n.t / .12 * .75 : 1); nc.globalAlpha = Math.min(1, (1 - k) * 3.4); nc.font = `800 ${s}px ${FONT}`; nc.lineWidth = s * .2; nc.strokeStyle = n.edge; nc.strokeText(n.text, x, y); nc.fillStyle = n.col; nc.fillText(n.text, x, y); }
  nc.globalAlpha = 1;
}
function drawSlam(n, x, y, k) { // 一桁ずつ落ちてくる大きな数字
  const fit = Math.min(n.size, G.w * .93 / (n.text.length * .56)), s = fit; nc.font = `900 ${s}px ${FONT}`; const ch = [...n.text], ws = ch.map(c => nc.measureText(c).width * .98), tot = ws.reduce((a, c) => a + c, 0); x = Math.min(G.w - tot / 2 - 12, Math.max(tot / 2 + 12, x)); nc.save(); nc.translate(x, y); nc.rotate(n.rot || 0); let px = -tot / 2; const gap = n.gap;
  ch.forEach((c, i) => { const t = n.t - i * gap; if (t < 0) { px += ws[i]; return; } if (!n.hit[i]) { n.hit[i] = 1; if (c !== ',') { SND.fx(n.snd || 'digit', i); n.thump && n.thump(i, ch.length); } } const e = Math.min(1, t / .1), z = 2.6 - 1.6 * (1 - Math.pow(1 - e, 3)), j = t < .16 ? (Math.random() - .5) * s * .06 : 0; nc.save(); nc.globalAlpha = Math.min(1, e * 1.6) * Math.min(1, (1 - k) * 5); nc.translate(px + ws[i] / 2 + j, j - (1 - e) * s * .4); nc.scale(z, z); nc.lineWidth = s * .17; nc.strokeStyle = n.edge; nc.strokeText(c, 0, 0); const g = nc.createLinearGradient(0, -s * .45, 0, s * .45); g.addColorStop(0, n.c1 || '#fff'); g.addColorStop(1, n.c2 || '#ffd0c8'); nc.fillStyle = t < .07 ? '#fff' : g; nc.fillText(c, 0, 0); nc.restore(); px += ws[i]; }); nc.restore();
}
const slam = (text, x, y, o) => { const n = Object.assign({ slam: 1, t: 0, text, x, y, hit: [], gap: Math.min(.075, .8 / text.length), size: 150, edge: '#7a0412' }, o); n.life = text.length * n.gap + (o.hold || 1.1); N.push(n); return text.length * n.gap; };
// ---- 保存 ----
const save = () => { if (GM.nosave || !h || !GM.playing) return; try { localStorage.setItem(KEY, JSON.stringify({ h, zero: f && f.zero, time: GM.time, max: GM.maxDmg, once: GM.once, cd: f && f.cd, next: f && f.next })); } catch (e) { } };
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && C.checkHero(s.h) ? s : null; } catch (e) { return null; } };
// ---- 入力 ----
const K = {}; const MAP = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'n', s: 'n', z: 'ok', ' ': 'ok', Enter: 'ok', j: 'ok', x: 'no', Escape: 'no', k: 'no', c: 'wear' };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, m = MAP[k]; if (m || '1234m'.includes(k)) e.preventDefault(); SND.start(); if (e.repeat && m !== 'u' && m !== 'n') return; if (m) K[m] = 1; if (k === 'm' && !e.repeat) { SND.mute(); return; } if ('1234'.includes(k) && k.length === 1) return wear(S[+k - 1]); press(m, e.repeat); });
addEventListener('keyup', e => { const m = MAP[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (m) K[m] = 0; }); addEventListener('blur', () => { for (const k in K) K[k] = 0; });
let menu = null; // { items:[要素], i, done }
function open(root, done, cancel, cols) { const items = [...root.querySelectorAll('.b')]; menu = { items, i: 0, done, cancel, cols }; items.forEach((e, i) => { e.onmouseenter = () => { if (menu && menu.items === items) { menu.i = i; mark(); } }; e.onclick = ev => { ev.stopPropagation(); SND.start(); if (menu && menu.items === items && !e.disabled) { menu.i = i; pick(); } }; }); mark(); }
const mark = () => menu.items.forEach((e, i) => e.classList.toggle('on', i === menu.i));
function pick() { const m = menu; if (m.items[m.i].disabled) return SND.fx('no'); SND.fx('ok'); if (!m.keep) menu = null; m.done(m.i); }
function press(m, rep) {
  if (menu) { if (m === 'ok' && !rep) return pick(); if (m === 'no' && menu.cancel) { const c = menu.cancel; menu = null; SND.fx('move'); return c(); } const d = m === 'r' || m === 'n' ? 1 : m === 'l' || m === 'u' ? -1 : 0; if (d) { let i = menu.i; do i = (i + d + menu.items.length) % menu.items.length; while (menu.items[i].disabled); menu.i = i; mark(); SND.fx('move'); } else if (m === 'wear') cycle(); return; }
  if (GM.scene === 'field') { if (m === 'ok') act(); else if (m === 'wear') cycle(); else if (m === 'no') pause(); }
  if (GM.tap && m === 'ok') GM.tap();
}
function wear(s) { if (!h || !h.armors[s] || !['field', 'battle'].includes(GM.scene) || (GM.scene === 'battle' && !menu)) return; h.wear = s; SND.fx('item'); if (GM.scene === 'battle') battleUI(); else { f.check(); hud(true); } }
const cycle = () => { const a = S.filter(s => h.armors[s]); if (a.length > 1) wear(a[(a.indexOf(h.wear) + 1) % a.length]); };
$('#gl').addEventListener('pointerdown', e => { SND.start(); if (GM.scene === 'field' && !menu) { const p = W.pick(e.clientX, e.clientY), n = f.near(); if (n && Math.hypot(p[0] - n.x, p[1] - n.z) < 2.6) return act(); f.goal = { x: p[0], z: p[1] }; } });
addEventListener('pointerdown', e => { if (GM.tap && !e.target.closest('.b')) GM.tap(); });
// ---- 題 ----
async function title() {
  GM.playing = false; GM.scene = 'title'; ui.innerHTML = ''; const s = load(); h = C.newHero(); h.seen = {}; f = new F.Field(h, 5); f.x = 0; f.z = 5.2; W.update(f, .01, { snap: true }); SND.song('field');
  const e = el(`<div class="full title"><h1>魔王24万</h1><p>きみの HP は 30。</p><div class="w ch">${s ? '<button class="b">つづきから</button>' : ''}<button class="b">はじめから</button></div></div>`);
  open(e, i => { e.remove(); if (s && i === 0) return start(s); if (!s) return how(); const c = el(`<div class="w dlg"><p>いまの記録（Lv ${s.h.lv}）は消えます。はじめから始めますか。</p><div class="ch"><button class="b">やめておく</button><button class="b">はじめから</button></div></div>`); open(c, j => { c.remove(); j ? how() : title(); }, () => { c.remove(); title(); }); });
}
function how() {
  GM.scene = 'how'; const k = .62, e = el(`<div class="full how"><div class="w"><h2>あそびかた</h2><ul>
  <li><div>${spr('hero', 's0', .8)}</div><div><kbd>← ↑ ↓ →</kbd><kbd>WASD</kbd>歩く。行きたい場所を押しても歩く</div></li>
  <li><div>${spr('monsters', 'm00', 1.1)}</div><div>魔物に近づくと 勝手に斬る。倒すと レベルが上がる。外側ほど強い</div></li>
  <li><div>${spr('key', 'key', .6)}</div><div>まん中の鍵の前で <kbd>Z</kbd> を押すと 魔王と戦う。いつでも挑める。負けても 何も失わない</div></li>
  <li><div>${[0, 1, 2, 3].map(i => spr('things', 'a' + i, .33)).join('')}</div><div>防具は 季節ごとに1着。防げる攻撃が ちがう。<kbd>1〜4</kbd> か <kbd>C</kbd> で着がえる</div></li></ul>
  <p style="margin:0"><kbd>Z</kbd><kbd>Space</kbd>決める、しらべる　<kbd>X</kbd>もどる、休む　<kbd>M</kbd>音</p><div class="ch"><button class="b">野原へ</button></div></div></div>`);
  open(e, () => { e.remove(); start(null); });
}
// ---- 野原 ----
function start(s) {
  h = s ? s.h : C.newHero(); h.seen = h.seen || {}; GM.time = s ? s.time || 0 : 0; GM.maxDmg = s ? s.max || 0 : 0; GM.once = s && s.once || {}; f = new F.Field(h, +q.get('seed') || (Date.now() & 0xffffff)); if (s && s.cd) for (const k in s.cd) if (s.cd[k] > 0) f.cd[k] = s.cd[k]; if (s && s.next) for (const k in f.next) if (s.next[k] > 0) f.next[k] = s.next[k]; f.zero = !!(s && s.zero); f.check(); f.ev.length = 0; GM.playing = true; toField(true);
}
function toField(snap) {
  GM.scene = 'field'; ui.innerHTML = ''; G.u.ab.value = 0; W.camP && W.update(f, .01, { snap });
  H1 = { st: el('<div class="w" id="st"></div>'), ar: el('<div class="w" id="ar"></div>'), ru: el('<div class="w" id="ru"></div>'), bu: el('<div class="w" id="bu" style="background:none;border:0;padding:0;pointer-events:none"></div>'), co: el('<div id="co" class="w" style="background:none;border:0;pointer-events:none"></div>'), pr: el('<div class="w" id="pr" hidden></div>'), lg: el('<div id="lg" class="w" style="background:none;border:0;padding:0;pointer-events:none"></div>'), tip: el('<div id="tip" class="w" style="background:none;border:0;pointer-events:none"></div>') };
  H1.pr.onclick = act; shown = {}; hud(true); SND.song('field'); if (!GM.once.go) tip('まん中の鍵を しらべてみよう', 9); save();
}
let H1 = {}, shown = {}, tipT = 0; const tip = (s, t) => { if (H1.tip) { H1.tip.textContent = s; tipT = t; } };
const log = s => { if (!H1.lg) return; const d = el(`<div>${s}</div>`, H1.lg); while (H1.lg.children.length > 5) H1.lg.firstChild.remove(); d.T = 5; };
function roll(id, v) { const o = shown[id]; if (o === undefined) return shown[id] = v; const d = v - o; return shown[id] = Math.abs(d) < Math.max(1, v * .004) ? v : o + d * .22; }
let hudT = 0;
function armorRows(next) { return S.map((s, i) => { const a = h.armors[s], A = C.ARMOR[s]; return `<button class="a ${h.wear === s ? 'on' : ''} ${a ? '' : 'no'}" data-s="${s}">${spr('things', 'a' + i, .42)}<span>${i + 1} ${a ? `${A.name}${next && next.known ? '' : `<small>${a.qname} Lv${a.lv}</small>`}` : `<small>${SN[i]}の国で 落ちる</small>`}</span><em>${a ? next ? next.known ? num2(b.taking(s)) : '？' : TY[A.guard] + 'に強い' : ''}</em></button>`; }).join(''); }
function hud(all) {
  const s = C.stats(h); H1.st.innerHTML = `<div class="lv">Lv <b>${h.lv}</b></div><div class="row"><span>HP</span><span>${num2(Math.max(0, roll('hp', f.hp)))} / ${num2(roll('mhp', s.hp))}</span></div><div class="bar"><i style="width:${Math.max(0, f.hp / s.hp * 100)}%"></i></div><div class="bar x"><i style="width:${h.exp / C.need(h.lv) * 100}%"></i></div><div class="row"><span>攻撃</span><span>${num2(roll('atk', s.atk))}</span></div><div class="row"><span>守り</span><span>${num2(roll('def', s.def))}</span></div>`;
  const key = h.wear + S.map(x => h.armors[x] ? h.armors[x].lv + h.armors[x].qname : '').join(); if (all || key !== H1.k) { H1.k = key; H1.ar.innerHTML = armorRows(); H1.ar.querySelectorAll('.a').forEach(e => e.onclick = () => wear(e.dataset.s)); }
  const m = Math.max(-1, ...Object.keys(h.seen).map(Number)); H1.ru.hidden = m < 0; if (m >= 0) { const B = C.BOSS[m], v = C.ruler(h, m); H1.ru.classList.toggle('z', v === 0); H1.ru.innerHTML = `<div class="row"><span>${B.move}</span><span>${C.fmt(B.atk)}</span></div><div>いま受けたら</div><b>${num2(roll('ru' + m, v))}</b>`; }
  H1.bu.innerHTML = [`${SN[f.bloom]}の国が 盛り（経験値 1.6倍）`, f.star > 0 && `星の加護 経験値 2倍 ${Math.ceil(f.star)}`, f.power > 0 && `井戸の力 攻撃 3倍 ${Math.ceil(f.power)}`, f.spite > 0 && `くやしさ 経験値 1.5倍 ${Math.ceil(f.spite)}`].filter(Boolean).join('<br>');
  H1.co.innerHTML = f.combo > 1 ? `<b>${f.combo}</b> 連続` : ''; const n = f.near(); H1.pr.hidden = !n || n.id === 'chest' || n.id === 'star' || !!n.follow || !!menu; if (n) H1.pr.innerHTML = `<kbd>Z</kbd>${n.name}`;
}
function act() { const n = f.near(); if (!n || menu) return; SND.fx('ok'); const r = f.touch(n); if (n.id === 'gate') GM.once.go = 1; if (r) talk(r); }
function talk(r) { GM.scene = 'talk'; H1.pr.hidden = true; for (const k in K) K[k] = 0; const e = el(`<div class="w dlg"><h3>${r.who}</h3>${r.text.map(t => `<p>${t}</p>`).join('')}<div class="ch">${(r.ask || ['とじる']).map(a => `<button class="b">${a}</button>`).join('')}</div></div>`); const end = () => { e.remove(); GM.scene = 'field'; }; open(e, i => { end(); if (r.ask && i === 0) r.yes(); }, end); }
function pause() { GM.scene = 'pause'; const e = el(`<div class="full res"><div class="w"><h2>ひとやすみ</h2><div class="row"><span>時間</span><span>${clock()}</span></div><div class="row"><span>倒した数</span><span>${FULL(h.kills)}</span></div><div class="row"><span>魔王に負けた数</span><span>${h.deaths}</span></div><div class="row"><span>武器</span><span>${h.weapon.name || ''} Lv${h.weapon.lv}</span></div><div class="ch"><button class="b">つづける</button><button class="b">題へもどる</button><button class="b">光とゆれ：${GM.calm ? 'ひかえめ' : 'ふつう'}</button></div></div></div>`); const end = () => { e.remove(); GM.scene = 'field'; }; open(e, i => { if (i === 2) { GM.calm = !GM.calm; try { localStorage.setItem('maou24:calm', GM.calm ? '1' : '0'); } catch (x) { } e.remove(); return pause(); } if (i) { save(); title(); } else end(); }, end); }
const clock = () => `${Math.floor(GM.time / 60)}分${String(Math.floor(GM.time % 60)).padStart(2, '0')}秒`;
let hold = 0;
function onField(ev) {
  for (const e of ev) switch (e.t) {
    case 'hit': { const p = [e.f.x + (Math.random() - .5) * .8, F.ground(e.f.x, e.f.z) + e.f.size * 1.1 + .5, e.f.z]; GM.maxDmg = Math.max(GM.maxDmg, e.dmg); pop({ w: p, text: num2(e.dmg), size: e.crit ? 46 : 28, col: e.crit ? '#ffe14a' : '#fff', edge: e.crit ? '#8a2a00' : '#1a1420', life: e.crit ? 1.1 : .8 }); W.burst(p[0], p[1] - .5, p[2] + .3, e.crit ? 18 : 7, e.crit ? '#ffd24a' : '#fff4d0', e.crit ? 8 : 5); if (e.crit) { W.shake = Math.max(W.shake, .22); hold = Math.max(hold, .045); W.ring(e.f.x, e.f.z, 2.4, '#ffd24a', .35); } SND.fx(e.crit ? 'crit' : 'hit', f.combo); break; }
    case 'kill': { const r = e.f.ring, y = F.ground(e.f.x, e.f.z) + .6; W.burst(e.f.x, y, e.f.z, [16, 22, 34, 120][r], W.SCOL[e.f.season], [6, 7, 8, 13][r], { s: .28 }); W.burst(e.f.x, y, e.f.z, [8, 12, 18, 60][r], ['#ffc2d8', '#7cc04a', '#f09a2c', '#e8f4ff'][e.f.season], 5, { leaf: true, m: 1, g: 3, life: 1.2 }); SND.fx('kill', e.combo); if (r === 3) { hold = .14; W.shake = .8; G.u.flash.value.set(1, 1, 1, .5); for (let i = 0; i < 4; i++) W.ring(e.f.x, e.f.z, 5 + i * 3, W.SCOL[e.f.season], .6 + i * .15); SND.fx('boom', 1); log(`${e.f.name} を 倒した`); } break; }
    case 'ouch': pop({ w: [f.x, F.ground(f.x, f.z) + 2.4, f.z], text: num2(e.dmg), size: 27, col: '#ff6a5a', edge: '#2a0408' }); W.shake = Math.max(W.shake, .25); SND.fx('ouch'); break;
    case 'level': SND.fx('level', e.up); W.pilA = Math.min(2.2, .9 + e.up * .16); W.ring(f.x, f.z, 3.4, '#ffd24a', .6); W.burst(f.x, F.ground(f.x, f.z) + .4, f.z, 20, '#ffe08a', 6, { g: -2, k: 2 }); pop({ w: [f.x, F.ground(f.x, f.z) + 3, f.z], text: `Lv ${e.lv}`, size: Math.min(62, 30 + e.up * 5), col: '#ffe27a', edge: '#6a3a00', life: 1.2, vy: -60 });
      if (e.wake) { hold = .22; W.pilA = 3.2; W.shake = .7; G.u.flash.value.set(1, .95, .75, .85); SND.fx('wake'); for (let i = 0; i < 5; i++) W.ring(f.x, f.z, 4 + i * 4, '#ffe6a0', .7 + i * .2, 3); W.burst(f.x, 1, f.z, 160, '#ffe6a0', 14, { g: 1, life: 1.4 }); slam('覚醒', G.w / 2, G.h * .27, { size: 120, gap: .12, hold: 1.2, edge: '#7a4a00', c2: '#ffd36a', snd: 'cut' }); pop({ x: G.w / 2, y: G.h * .27 + 92, text: 'ぜんぶの力が 2倍', size: 30, life: 2, vy: 0, t: -.25 }); } break;
    case 'zero': GM.once.zero = 1; setTimeout(() => { SND.fx('zero'); }, 350); slam(FULL(C.BOSS[0].atk), G.w / 2, G.h * .3, { size: 110, hold: .5, gap: .04, edge: '#7a0412' }); setTimeout(() => { if (GM.scene !== 'field') return; hold = .2; G.u.flash.value.set(1, .95, .7, .6); slam('0', G.w / 2, G.h * .3, { size: 230, hold: 1.9, edge: '#7a4a00', c2: '#ffd36a', snd: 'zero' }); pop({ x: G.w / 2, y: G.h * .3 + 130, text: 'この防具なら ふつうの攻撃は もう効かない', size: 30, life: 2.8, vy: 0 }); }, 950); break;
    case 'item': { const it = e.it, big = it.q >= 5; if (it.better) { SND.fx(big ? 'rare' : 'item'); log(`<span style="color:${big ? '#ffd36a' : '#fff'}">${it.name} Lv${it.lv} を 手に入れた</span>`); pop({ w: [e.x, F.ground(e.x, e.z) + 1.6, e.z], text: it.name, size: big ? 40 : 22, col: big ? '#ffd36a' : '#cfe8ff', edge: big ? '#7a3a00' : '#14202e', life: big ? 2.2 : 1.4 }); if (big) { W.shake = .5; hold = .1; for (let i = 0; i < 3; i++) W.ring(e.x, e.z, 3 + i * 2, '#ffd36a', .7, 3); W.burst(e.x, 1, e.z, 70, '#ffd36a', 9); } } break; }
    case 'faint': SND.fx('faint'); G.u.flash.value.set(0, 0, 0, 1); log(`${e.f.name} に やられた。気がつくと 台座の前にいた`); W.camP.set(f.x, 0, f.z); break;
    case 'bloom': tip(`${SN[e.s]}の国が 盛りを むかえた`, 4); break; case 'lord': log(`${SN[e.f.season]}の奥に ${e.f.name} が 現れた`); break;
    case 'appear': if (e.o.id === 'star') { SND.fx('fall'); tip(`${SN[e.o.season]}の国に 星が落ちた`, 5); } if (e.o.id === 'peddler') tip(`${SN[e.o.season]}の国に 旅の商人が いる`, 5); if (e.o.id === 'lost') tip(`${SN[e.o.season]}の国で だれかが 泣いている`, 5); if (e.o.id === 'chest') log(`${SN[e.o.season]}の国に 宝箱が 見える`); break;
    case 'open': W.burst(e.o.x, .8, e.o.z, 40, '#ffd36a', 7); break; case 'star': SND.fx('wake'); W.ring(f.x, f.z, 6, '#9fd4ff', .8, 3); log('星の加護。22秒のあいだ 経験値が 2倍'); break;
    case 'home': SND.fx('rare'); log('迷子のぷには 家に帰った。経験値を たくさんもらった'); W.burst(e.o.x, .8, e.o.z, 60, '#ffb0d0', 6); break; case 'sleep': SND.fx('heal'); G.u.flash.value.set(.02, 0, .04, 1); break; case 'power': SND.fx('bell'); W.shake = .4; break;
    case 'dummy': W.props.dummy.shake = 1; SND.fx('crit'); GM.maxDmg = Math.max(GM.maxDmg, e.dmg); slam(FULL(e.dmg), ...W.project(e.x, 3.2, e.z).slice(0, 2), { size: 64, gap: .03, hold: .8, edge: '#4a2a00' }); log('かかしは 気にしていない'); break;
    case 'say': log(e.text); break; case 'boss': enter(); break; case 'wind': break;
  }
}
// ---- 魔王戦 ----
const TX = { 0: ['来たか。'], talk: [null, '「……いまのは すこし 痛かった。」', '「名を 聞いておこう。……いや。あとでいい。」', '「四季を 止めたのは わたしだ。動けば いつか 終わるからだ。」'] };
async function enter() {
  save(); GM.scene = 'move'; if (H1.pr) H1.pr.hidden = true; SND.fx('gate'); SND.song(null); for (let i = 0; i < 34; i++) { W.zoom = 1 - i / 34 * .72; W.shake = i * .006; W.sparks.add({ x: (Math.random() - .5) * 6, y: 1 + Math.random() * 4, z: 3, vx: 0, vy: 0, vz: -9, life: .5, s: .4, k: 2, ...G.col('#ffcf6a', 2) }); G.u.flash.value.set(1, .9, .65, Math.pow(i / 34, 3)); GM.fl = 1; await wait(.04); }
  b = new C.Battle(h, C.rng(Date.now() & 0xffffff), h.seen); ui.innerHTML = ''; N.length = 0; W.zoom = 1; HALL.reset(); GM.scene = 'battle'; G.u.flash.value.set(0, 0, 0, 1); GM.fl = 0; shown = {}; HALL.zoomT = .55; SND.fx('bell'); await wait(1.5); HALL.zoomT = 0; SND.song('boss', 0); battleUI(); await say(h.deaths ? ['「また 来たのか。」', '「来たか。」', '「……増えたな。数字が。」'][Math.min(2, h.deaths > 4 ? 2 : h.deaths % 2 ? 0 : 1)] : '「来たか。」', .9); turn();
}
function battleUI() {
  const s = C.stats(h), x = b.next(), B = C.BOSS[b.bar]; for (const i of ['bb', 'bs', 'ba', 'bt']) if (!$('#' + i)) el(`<div class="w" id="${i}"></div>`);
  $('#bb').innerHTML = `<div class="row"><b>魔王</b><span>${[0, 1, 2, 3].map(i => `<i class="gem ${i < b.bar ? 'x' : ''}"></i>`).join('')}</span></div><div class="bar"><i style="width:${b.bhp / B.hp * 100}%"></i></div><div class="row"><span>${num2(Math.max(0, b.bhp))}</span><span>${num2(B.hp)}</span></div>`;
  $('#bs').innerHTML = `<div class="row"><span>旅人</span><span>Lv ${h.lv}</span></div><div class="row"><span>HP</span><span>${num2(Math.max(0, b.hp))} / ${num2(s.hp)}</span></div><div class="bar"><i style="width:${Math.max(0, b.hp / s.hp * 100)}%"></i></div>`;
  $('#ba').innerHTML = `<p>${x.known ? `次の技　${x.move}（${TY[x.type]}）<br>受ける数字` : '次の技　？？？'}</p>` + armorRows(x); $('#ba').querySelectorAll('.a').forEach(e => e.onclick = () => wear(e.dataset.s));
}
async function say(t, s) { const e = $('#bt'); if (e) e.innerHTML = t; await wait(s || .7); }
const CMD = ['attack', 'charge', 'guard', 'potion', 'run'];
function turn() {
  if (dead) return; battleUI(); const e = el(`<div class="w" id="bm">${['たたかう', 'ためる', 'まもる', `くすり ${b.potions}`, 'にげる'].map((t, i) => `<button class="b" ${i === 3 && !b.potions ? 'disabled' : ''}>${t}</button>`).join('')}</div>`); say(b.charge ? '力が 満ちている。次の攻撃は 3倍。' : b.next().known ? `魔王は ${b.next().move} の かまえ。` : '魔王が こちらを 見ている。', 0);
  open(e, i => { e.remove(); play(CMD[i]); }); if (GM.auto) setTimeout(() => { if (menu && GM.scene === 'battle') { const c = AUTO.fight(b); menu.i = CMD.indexOf(c); pick(); } }, 60);
}
async function play(cmd) {
  const s0 = C.stats(h), ev = b.act(cmd), H = HALL;
  for (const e of ev) switch (e.t) {
    case 'run': await say('にげだした。', .5); return leave('run');
    case 'heal': SND.fx('heal'); H.burst(H.POS.hero[0], 1, H.POS.hero[2] + .2, 60, '#9affb0', 4, { g: -3 }); battleUI(); await say('くすりを のんだ。HP が 全部もどった。', .7); break;
    case 'charge': SND.fx('charge'); say('力を ためている。', 0); for (let i = 0; i < 16; i++) { H.burst(H.POS.hero[0], .8, H.POS.hero[2] + .2, 7, '#ffd36a', 4, { g: -6 }); H.wave(H.POS.hero[0], .1, H.POS.hero[2], 2.5, '#ffd36a', .4); await wait(.05); } break;
    case 'guard': await say('身を まもっている。', .45); break;
    case 'hit': { const pw = Math.max(0, Math.min(1, e.dmg / C.BOSS[Math.min(3, b.bar)].hp * 4)), big = e.crit || e.charged; GM.maxDmg = Math.max(GM.maxDmg, e.dmg); say(e.charged ? 'ためた力を たたきこむ。' : '旅人の 攻撃。', 0); await H.heroAttack(wait, e.dmg ? Math.max(.15, pw) : 0, big); if (big) { SND.fx('boom', .4); G.u.flash.value.set(1, .97, .85, .55); hold = .07; } const p = H.project(H.POS.boss); const t = slam(FULL(e.dmg), p[0], p[1], { size: e.dmg ? Math.min(150, 66 + pw * 50 + (big ? 34 : 0)) : 70, gap: Math.min(.03, .3 / FULL(e.dmg).length), hold: .75, edge: big ? '#8a4a00' : '#14306a', c2: big ? '#ffd36a' : '#bfe0ff', rot: .05, snd: 'none' }); setTimeout(() => H.heroBack(), 60); battleBar(e.left); if (!e.dmg) await say('かすりもしない。', .8); else await wait(t + .5); break; }
    case 'break': { SND.fx('glass'); SND.fx('boom', 1.2); G.u.flash.value.set(1, 1, 1, .9); hold = .16; await H.breakBar(e.bar, wait); if (e.bar < 4) { SND.song('boss', e.bar); await wait(.3); if (e.bar === 3) { SND.fx('bell'); say(TX.talk[3], 0); await wait(1.4); await H.trueForm(wait); SND.fx('boom', 1.5); await wait(.6); } else { await say(TX.talk[e.bar], 1.6); } H.rest(); battleUI(); } break; }
    case 'win': return leave('win');
    case 'strike': await strike(e, s0); break;
    case 'lose': return leave('lose', e.short);
  }
  if (!b.over) turn();
}
const battleBar = v => { const n = $('#bb .row:last-child span'); if (n) n.textContent = num2(v); const e = $('#bb .bar i'); if (e) e.style.width = (v ? v / C.BOSS[Math.min(3, b.bar)].hp * 100 : 0) + '%'; };
async function strike(e, s0) {
  const H = HALL; say(`魔王の ${e.move}。`, 0); SND.fx(e.bar ? 'charge' : 'step'); await H.strike(e.type, e.bar, wait); const frac = e.dmg / s0.hp; H.after(e.dmg, frac); const p = H.project(H.POS.hero);
  if (!e.dmg) { SND.fx('zero'); G.u.flash.value.set(1, .95, .75, .35); slam('0', p[0] + G.w * .08, p[1], { size: 170, hold: .8, edge: '#7a4a00', c2: '#ffd36a', snd: 'none' }); battleUI(); await say(`${C.fmt(e.raw)} を 防いだ。`, 1); H.rest(); return; }
  SND.fx('boom', Math.min(1.6, .4 + frac)); G.u.flash.value.set(1, .86, .82, .9); hold = frac >= 1 ? .2 : .08; const tx = FULL(e.dmg), t = slam(tx, frac >= 1 ? G.w / 2 : p[0] + G.w * .1, G.h * (frac >= 1 ? .4 : .5), { size: frac >= 1 ? 235 : 110, rot: -.07, gap: Math.min(.085, .9 / tx.length), hold: frac >= 1 ? 1.5 : .9, thump: () => { H.shake = Math.max(H.shake, .25 + Math.min(.5, frac * .4)); } });
  const bs = $('#bs'); battleUI(); if (bs) bs.animate([{ transform: 'translateX(-9px)' }, { transform: 'translateX(9px)' }, { transform: 'none' }], { duration: 90, iterations: 3 }); await wait(t + .2); await say(e.fit > 0 ? `${C.ARMOR[h.wear].name}が 威力を 四分の一にした。` : e.fit < 0 ? `${C.ARMOR[h.wear].name}には よく効く。威力が 2倍。` : `${num2(e.dmg)} の ダメージ。`, e.hp > 0 ? .75 : .9); H.rest(); if (e.hp <= 0) { H.lie = true; await wait(.6); }
}
async function leave(how, short) {
  save(); SND.song(null); if (how === 'win') return ending(); if (how === 'lose') { h.deaths++; f.spite = 40; GM.scene = 'lose'; SND.fx('bell'); const i = b.bar, x = C.BOSS[i], a = C.ARMOR[S.find(s => C.ARMOR[s].guard === x.type)], first = h.deaths === 1; ui.innerHTML = ''; const e = el(`<div class="full lose"><h2>${first ? '一撃だった。' : 'たおれた。'}</h2><div style="margin-top:1em">あと</div><div class="n">${num2(short)}</div><div>たりなかった</div><div class="w ch"><button class="b">野原へ もどる</button>${first ? '' : '<button class="b">すぐに もう一度</button>'}</div></div>`); N.length = 0; if (GM.auto) setTimeout(() => menu && pick(), 900); return open(e, j => { f.hp = C.stats(h).hp; f.x = 0; f.z = 5.4; toField(true); if (j) return enter(); G.u.flash.value.set(0, 0, 0, 1); if (first) tip('魔物を 倒して レベルを上げよう', 8); else if (i > 0 && !h.armors[S.find(s => C.ARMOR[s].guard === x.type)]) tip(`${TY[x.type] || '呪'}に強い防具は ${SN[S.findIndex(s => C.ARMOR[s].guard === (x.type === 'all' ? 'curse' : x.type))]}の国で 落ちる`, 8); }); }
  f.x = 0; f.z = 5.4; f.hp = C.stats(h).hp; G.u.flash.value.set(0, 0, 0, 1); toField(true);
}
// ---- 終わり：止まっていた四季が めぐりはじめる ----
const YC = [['#f7b4cc', '#9ccc62'], ['#4c9a36', '#63a83a'], ['#e8822c', '#c4963e'], ['#eef4fc', '#eaf0f8']];
async function ending() {
  GM.scene = 'win'; ui.innerHTML = ''; await wait(.5); SND.fx('bell'); const e0 = el('<div class="full end"><p>「そうか。<br>では 春から 始めるといい。」</p></div>'); await HALL.die(wait); SND.fx('boom', 1.6); G.u.flash.value.set(1, 1, 1, 1); GM.fl = 1; await wait(1); e0.remove();
  GM.scene = 'ending'; GM.fl = 0; f.foes = []; f.things = []; f.x = 0; f.z = 5; f.dir = 'up'; f.moving = false; W.update(f, .02, { snap: true, year: 0 }); SND.song('field'); const e = el('<div class="full end"><p></p></div>'), p = e.firstChild, L = ['止まっていた 四季が、動きだした。', '春のあとに 夏がきて、', '夏のあとに 秋がきて、', '秋のあとに 冬がきて、', `そして また 春がきた。<br>旅人の HP は ${num2(C.stats(h).hp)} だった。`];
  GM.year = 0; GM.yearOn = 1; W.drifts.visible = W.keySpr.m.visible = false; for (let i = 0; i < L.length; i++) { GM.year = i % 4; SND.season(GM.year); p.style.opacity = 0; await wait(.5); p.innerHTML = L[i]; p.style.opacity = 1; await wait(i === 0 ? 3.4 : i === 4 ? 4.6 : 3.2); } e.remove();
  h.won = (h.won || 0) + 1; save(); const r = el(`<div class="full res"><div class="w"><h2>魔王を 倒した</h2>${[['時間', clock()], ['レベル', h.lv], ['倒した魔物', FULL(h.kills)], ['魔王に負けた数', h.deaths], ['はじめの攻撃', 11], ['最大ダメージ', num2(GM.maxDmg)]].map(a => `<div class="row"><span>${a[0]}</span><span>${a[1]}</span></div>`).join('')}<div class="ch"><button class="b">題へもどる</button><button class="b">この世界を 歩きつづける</button></div></div></div>`); GM.ended = true; if (GM.auto) return; open(r, i => { GM.yearOn = 0; W.year.value = 0; W.drifts.visible = W.keySpr.m.visible = true; if (i === 0) title(); else { f = new F.Field(h, 77); f.zero = true; toField(true); } });
}
// ---- 毎こま ----
const VC = new THREE.Vector3(); let last = 0; GM.fps = 60;
function frame(now) {
  requestAnimationFrame(frame); let dt = Math.min(.05, (now - last) / 1000 || .016); last = now; GM.fps += (1 / Math.max(.001, dt) - GM.fps) * .03; tick(dt);
}
function tick(dt) {
  GM.t += dt; const rt = dt; if (hold > 0) { hold -= dt; dt *= .06; } dt *= speed; const battle = ['battle', 'lose', 'win'].includes(GM.scene); if (battle && K.ok && !menu) dt *= 1.8;
  for (const w of waits) w.s -= dt; const due = waits.filter(w => w.s <= 0); waits = waits.filter(w => w.s > 0); due.forEach(w => w.ok());
  if (GM.scene === 'field') { GM.time += dt; const i = GM.auto ? AUTO.walk(f, GM.st = GM.st || {}) : { x: (K.r || 0) - (K.l || 0), z: (K.n || 0) - (K.u || 0) }; f.step(dt, i); const ev = f.ev.splice(0); if (ev.length) onField(ev); if (GM.scene === 'field') { SND.season(F.seasonAt(f.x, f.z)); if ((hudT -= rt) < 0) { hudT = .07; hud(); } if (tipT > 0 && (tipT -= rt) <= 0) H1.tip.textContent = ''; for (const d of [...H1.lg.children]) if ((d.T -= rt) < 0) d.remove(); else if (d.T < .6) d.style.opacity = 0; if ((GM.sv = (GM.sv || 0) + rt) > 5) { GM.sv = 0; save(); } if (GM.auto && GM.time > (GM.nb || 70)) { GM.nb = GM.time + 75; f.emit('boss'); } } }
  if (GM.scene === 'title') { f.t += dt; f.x = Math.sin(GM.t * .07) * 7; f.z = 5 + Math.cos(GM.t * .09) * 3; }
  if (back) back.style.display = ['title', 'how', 'pause'].includes(GM.scene) || GM.ended ? '' : 'none'; if (!GM.fl) G.u.flash.value.w *= Math.exp(-5.5 * rt); if (GM.scene === 'ending' || GM.yearOn) { const y = W.year; y.value += (1 - y.value) * (1 - Math.exp(-1.5 * rt)); const c = G.RGB(YC[GM.year][0]), g = G.RGB(YC[GM.year][1]), k = 1 - Math.exp(-2 * rt); W.yearC.value.lerp(VC.set(c.r, c.g, c.b), k); W.drifts.visible = GM.year === 3; W.yearG.value.lerp(VC.set(g.r * 1.15, g.g * 1.15, g.b * 1.15), k); }
  if (GM.calm) { const w = G.u.flash.value; w.w = Math.min(w.w, w.x + w.y + w.z < .5 ? 1 : .18); HALL.flash = Math.min(HALL.flash, .18); HALL.shake *= .25; W.shake *= .25; HALL.ab = 0; HALL.bossHit = 0; HALL.fx.intensity = Math.min(HALL.fx.intensity, 4); } G.u.time.value = GM.t % 10; if (battle) { HALL.update(dt); if (HALL.flash > .02) G.u.flash.value.set(1, 1, 1, Math.max(G.u.flash.value.w, HALL.flash)); G.render(HALL.scene, HALL.cam); } else { if (GM.scene === 'title') { W.hero.m.visible = W.slash.visible = false; } else W.hero.m.visible = true; G.u.ab.value *= .9; W.update(f, dt, GM.yearOn ? { year: GM.year, storm: 4 } : {}); if (GM.scene === 'title') W.hero.m.visible = false; G.render(W.scene, W.cam); } drawNums(rt);
}
GM.tick = tick; GM.get = () => ({ h, f, b, menu }); GM.enter = enter; GM.ending = ending; GM.startWith = s => start(s); GM.pop = pop;
function size() { const w = innerWidth, hh = innerHeight; G.size(w, hh); const d = Math.min(2, devicePixelRatio || 1); num.width = w * d; num.height = hh * d; W.cam.aspect = HALL.cam.aspect = w / hh; W.cam.updateProjectionMatrix(); HALL.cam.updateProjectionMatrix(); }
// 確認用の引数で、途中から始める
function made(lv) { const x = C.newHero(); x.lv = lv; x.seen = {}; const lq = C.QUALITY[1]; C.makeItem(x, 'weapon', 'haru', Math.max(1, lv - 3), lq); for (const s of S) C.makeItem(x, 'armor', s, Math.max(1, lv - 3), lq); return x; }
GM.made = made;
async function boot() {
  if (window.TESTING) return; HALL.onCut = (i) => SND.fx('cut', i); G.init($('#gl')); await G.load(); W.build(); HALL.build(); size(); addEventListener('resize', size); if (location.pathname.includes('/games/')) back = $('#back'), back.hidden = false; else $('#back').remove(); if (q.has('mute')) SND.on = false; speed = +q.get('speed') || 1; GM.auto = q.has('auto'); try { const c = localStorage.getItem('maou24:calm'); GM.calm = c === null ? matchMedia('(prefers-reduced-motion: reduce)').matches : c === '1'; } catch (e) { } GM.nosave = ['lv', 'auto', 'ending', 'boss', 'howto'].some(k => q.has(k));
  requestAnimationFrame(frame); const lv = +q.get('lv'); if (q.has('howto')) { await title(); menu = null; ui.innerHTML = ''; how(); } else if (lv || GM.auto || q.has('boss') || q.has('ending')) { start({ h: lv ? made(lv) : { ...C.newHero(), seen: {} }, time: 0 }); if (q.has('boss')) { if (lv) h.seen = { 0: 1, 1: 1, 2: 1, 3: 1 }; enter(); } if (q.has('ending')) { b = new C.Battle(h, C.rng(1), h.seen); ending(); } } else title(); GM.ready = true;
}
addEventListener('DOMContentLoaded', boot);
addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
})();
