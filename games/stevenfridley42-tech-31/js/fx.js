// ===== 行動のたびの場面イラスト・「1週間が経った」・顔つきの会話ログ =====
const FX = { saidReady: -9, next: null, cmd: null, flag: null, partner: null, draftK: null, collect: null, inAct: false, hold: false, busy: false, talk: [], recent: [], last: null, rivalSlot: -1, timer: 0 };

// ---------- 場面（手前は2倍のドットで「寄り」の絵にする） ----------
const HW = 160, HH = 60;
function fDesk(F, x, y, w) {
  F.rect(x, y, w, 2, SC.woodL); F.rect(x, y + 2, w, 1, SC.woodD); F.rect(x, y + 3, w, HH - y, SC.wood);
  for (let i = x + 4; i < x + w - 8; i += 14) { F.rect(i, y + 6, 10, 9, mul(SC.wood, .84)); F.rect(i, y + 6, 10, 1, SC.woodD); F.px(i + 5, y + 10, SC.gold); }
  F.rect(x, y + 3, 1, HH, SC.woodD); F.rect(x + w - 1, y + 3, 1, HH, SC.woodD);
}
function fBigBook(F, x, y, w = 22, lines = 3, red = true) {
  const h = 5, m = w / 2 | 0;
  F.poly([[x, y], [x + m, y + 1], [x + m, y + h], [x, y + h - 1]], C('#f6eedc')); F.poly([[x + m, y + 1], [x + w, y], [x + w, y + h - 1], [x + m, y + h]], C('#e6d8bc'));
  F.rect(x - 1, y + h - 1, w + 2, 1, C('#6a2a1a'));
  for (let k = 0; k < lines; k++) { F.rect(x + 2, y + 1 + k * 1.2 | 0, m - 4, 1, C('#8a7a6a')); F.rect(x + m + 2, y + 1 + k * 1.2 | 0, m - 4, 1, C('#8a7a6a')); }
  if (red) F.rect(x + 2, y + 1, 2, 2, SC.red);
}
function fPage(F, x, y, w, h, strike) { F.rect(x, y, w, h, C('#f4ecd8')); F.rect(x, y + h, w, 1, C('#b8a888')); for (let k = 1; k < h - 1; k += 2) F.rect(x + 1, y + k, w - 2 - (k % 3), 1, C('#8a7a6a')); if (strike) for (let k = 1; k < h - 1; k += 4) F.line(x, y + k + 1, x + w - 1, y + k, SC.red); }
function fQ(F, x, y, c = C('#3a2a1a')) { [[0, 0], [1, 0], [2, 1], [1, 2], [1, 4]].forEach(([i, j]) => F.px(x + i, y + j, c)); }
function fHeads(F, y, seed) { const hs = ['#3a2a1a', '#6a4a2a', '#2a2a2a', '#a07a4a', '#c8b088', '#5a3a2a']; for (let x = 6, k = 0; x < HW; x += 13, k++) { const cl = (k + seed) % 4 === 0 ? C('#26232a') : (k + seed) % 4 === 1 ? C('#7a5636') : C(hs[(k * 7 + seed) % hs.length]); F.disc(x, y, 5, cl); F.rect(x - 7, y + 3, 14, 6, (k % 3 === 0) ? C('#2f4f86') : (k % 3 === 1) ? C('#efe9da') : C('#7a5636')); } }
function fCandle(F, x, y, t = 6) { sCandle(F, x, y, t); }
function fCoins(F, x, y) { for (let k = 0; k < 4; k++) { F.rect(x, y - k * 1, 5, 1, k % 2 ? SC.goldD : SC.gold); } F.rect(x + 7, y, 5, 1, SC.gold); F.rect(x + 7, y - 1, 5, 1, SC.goldD); }

function aBg(b, pk, v, nt) {
  const o = { inn: { wall: 'plaster', floor: 'wood' }, univ: { wall: 'stone', floor: 'tile' }, library: { wall: 'wood', floor: 'wood' }, order: { wall: 'stone', floor: 'tile' }, church: { wall: 'stone', floor: 'tile', wainscot: false }, chapel: { wall: 'plaster', floor: 'tile' } }[pk] || { wall: 'plaster', floor: 'wood' };
  bgInside(b, o);
  const night = !!nt;
  if (pk === 'univ') { sVault(b, [0, 80, 240, 320], 0, 14); [0, 80, 240, 311].forEach(x => sColumn(b, x - 4, 14, FLOOR)); sWindow(b, 34, 22, 18, 36, 'stained'); sWindow(b, 270, 22, 18, 36, 'stained'); sTapestry(b, 100, 20, 20, 30, '#2a4a8a', 'cross'); sTapestry(b, 200, 20, 20, 30, '#8a2a2a', 'keys'); }
  else if (pk === 'library') { sShelf(b, 4, 12, 70, 78, true); sShelf(b, 246, 12, 70, 78); sShelf(b, 80, 16, 34, 60); sShelf(b, 206, 16, 34, 60, true); sWindow(b, 150, 14, 20, 34, 'plain'); }
  else if (pk === 'order') { [30, 110, 210, 290].forEach(x => sColumn(b, x - 4, 10, FLOOR, 8)); sVault(b, [0, 110, 210, 320], 0, 10); sWindow(b, 152, 16, 16, 34, 'plain', night ? 'night' : null); sCross(b, 66, 24, 18); sShelf(b, 230, 30, 40, 50, true); }
  else if (pk === 'church' || pk === 'chapel') { sVault(b, [0, 64, 256, 320], 0, 16); sWindow(b, 22, 22, 16, 42, 'stained', true); sWindow(b, 282, 22, 16, 42, 'stained', true); if (pk === 'church') sRose(b, 160, 22, 14); sTapestry(b, 70, 24, 18, 30, '#8a2a2a', 'cross'); }
  else { for (let x = 0; x < SCW; x++) for (let y = 0; y < 8; y++) b.px(x, y, mul(SC.woodD, .9)); for (let x = 16; x < SCW; x += 58) b.rect(x, 0, 6, 10, SC.wood); sWindow(b, 262, 20, 26, 42, 'plain', night ? 'night' : null); sShelf(b, 10, 20, 56, 66, true); if (v === 2) sFireplace(b, 214, 46); }
}
const ACTS = {
  a_lectio: { ch: c => [[80, 43, c.look, 'down']], front(F, c) { fDesk(F, 44, 37, 74); fBigBook(F, 68, 32, 24); sBook(F, 48, 34, '#2a4a7a'); sBook(F, 49, 31, '#8a2a2a'); sBook(F, 50, 28, '#3a6a3a'); F.rect(100, 34, 3, 3, SC.ink); F.line(103, 28, 101, 34, C('#f4f4f4')); fCandle(F, 110, 37, 7); }, post(X, c) { glow(X, 222, 58, 70); if (c.v === 2) X.drawImage(catSprite(0), 100, 58); } },
  a_coll: { ch: c => [[80, 43, c.look, 'down']], front(F) { fDesk(F, 26, 37, 108); fBigBook(F, 32, 32, 20, 3); fBigBook(F, 70, 32, 20, 3, false); fBigBook(F, 106, 32, 20, 3); F.rect(56, 39, 9, 13, C('#efe2c4')); for (let k = 41; k < 51; k += 2) F.rect(57, k, 7, 1, C('#8a7a6a')); F.disc(98, 30, 3.5, SC.goldD); F.disc(98, 30, 2.5, C('#cfe8f0')); F.line(100, 33, 103, 37, SC.woodD); fCandle(F, 30, 37, 5); }, post(X) { glow(X, 62, 60, 50); glow(X, 196, 60, 40, 'rgba(200,230,255,.25)'); } },
  a_quaes: { back(F) { F.rect(84, 6, 60, 32, C('#a87a4a')); F.rect(84, 6, 60, 1, SC.woodD); F.rect(84, 37, 60, 1, SC.woodD); const P = [[88, 9], [104, 12], [122, 8], [92, 24], [112, 25], [130, 22]]; P.forEach(([x, y], k) => { F.rect(x, y, 10, 9, C('#f4ecd8')); F.px(x + 5, y, SC.red); if (k % 2 === 0) fQ(F, x + 4, y + 2); else for (let j = 2; j < 8; j += 2) F.rect(x + 2, y + j, 6, 1, C('#8a7a6a')); }); F.line(93, 13, 109, 16, SC.red); F.line(109, 16, 127, 12, SC.red); F.line(97, 28, 117, 29, SC.red); F.line(117, 29, 135, 26, SC.red); F.line(109, 16, 117, 29, SC.red); }, ch: c => [[66, 52, c.look, 'right']], front(F) { F.rect(30, 50, 14, 3, SC.woodL); F.rect(31, 53, 2, 7, SC.woodD); F.rect(41, 53, 2, 7, SC.woodD); sBook(F, 32, 47, '#5a2a5a'); }, post(X) { lightShafts(X, [[150, 10, 30]]); } },
  a_disp: { back(F) { sLectern(F, 30, 30); sLectern(F, 122, 30); }, ch: c => [[42, 50, c.look, 'right'], [118, 50, c.opp, 'left']], front(F, c) { fHeads(F, 57, c.v); }, post(X) { lightShafts(X, [[30, 20, 18], [270, 20, 18]]); } },
  a_obs: { back(F, c) {
      if (c.field === 4) { sTable(F, 54, 40, 50); F.poly([[76, 39], [82, 30], [88, 39]], C('#bfe4f2')); F.line(82, 30, 88, 39, C('#ffffff')); }
      else if (c.field === 3) { F.rect(18, 6, 34, 30, C('#1a2448')); for (let k = 0; k < 14; k++) F.px(20 + (hsh(k, 1, 7) * 30 | 0), 8 + (hsh(k, 2, 7) * 26 | 0), C('#f4f0c0')); F.disc(44, 13, 3, C('#f4ecc0')); F.rect(17, 5, 36, 1, SC.woodD); F.rect(17, 36, 36, 2, SC.woodD); F.rect(34, 6, 1, 30, SC.woodD); sTable(F, 70, 40, 44); for (let a = 0; a < 6.28; a += .1) { F.px(92 + Math.cos(a) * 7, 32 + Math.sin(a) * 7, SC.gold); F.px(92 + Math.cos(a) * 7, 32 + Math.sin(a) * 3, SC.goldD); F.px(92 + Math.cos(a) * 3, 32 + Math.sin(a) * 7, SC.goldD); } F.disc(92, 32, 1.5, C('#3a6ab0')); F.rect(91, 39, 2, 2, SC.woodD); }
      else { sTable(F, 50, 40, 60); for (let k = 0; k < 4; k++) { const x = 56 + k * 12; F.rect(x, 34, 2, 6, C('#4a8a3a')); F.disc(x + 1, 33, 2.5, C('#6aaa4a')); } F.disc(100, 37, 3, C('#9a9488')); F.rect(97, 37, 7, 3, C('#7a746a')); }
    }, ch: c => c.field === 4 ? [[108, 48, c.look, 'left']] : c.field === 3 ? [[62, 50, c.look, 'up']] : [[80, 49, c.look, 'down']],
    post(X, c) {
      if (c.field === 4) { X.save(); X.fillStyle = 'rgba(255,240,180,.35)'; X.beginPath(); X.moveTo(0, 0); X.lineTo(40, 0); X.lineTo(166, 66); X.lineTo(160, 72); X.closePath(); X.fill(); ['#ff4040', '#ff9a30', '#ffe040', '#50d050', '#4080ff', '#8050e0'].forEach((col, k) => { X.strokeStyle = col; X.globalAlpha = .7; X.lineWidth = 3; X.beginPath(); X.moveTo(172, 70); X.lineTo(316, 30 + k * 9); X.stroke(); }); X.restore(); glow(X, 170, 70, 30, 'rgba(255,255,255,.5)'); }
      else if (c.field === 3) glow(X, 88, 26, 40, 'rgba(180,200,255,.3)'); else lightShafts(X, [[260, 22, 22]]);
    } },
  a_med: { back(F) { F.rect(66, 32, 28, 13, C('#efe6d2')); F.rect(66, 35, 28, 3, SC.red); F.rect(66, 44, 28, 1, C('#a89c86')); sCross(F, 79, 10, 18); fCandle(F, 70, 32, 7); fCandle(F, 88, 32, 7); }, ch: c => [[80, 56, c.look, 'up']], post(X) { lightShafts(X, [[150, 0, 26]], 'rgba(255,230,190,.16)'); glow(X, 142, 48, 40); glow(X, 178, 48, 40); vignette(X, .3); } },
  a_comm: { ch: c => [[80, 43, c.look, 'down']], front(F, c) { fDesk(F, 40, 37, 80); fBigBook(F, 62, 31, 34, 4); F.line(98, 26, 95, 33, C('#ffffff')); F.rect(94, 33, 2, 2, SC.ink); fCandle(F, 46, 37, 4); if (c.flag === 'fail') for (let k = 0; k < 6; k++) F.disc(20 + k * 22 + (k % 2) * 6, 55 + (k % 3), 2.5, C('#e8dcc0')); else [6, 22, 126, 144].forEach((x, k) => fPage(F, x, 50 + (k % 2) * 4, 9, 6)); }, post(X, c) { if (c.flag === 'found') { glow(X, 160, 64, 110, 'rgba(255,220,120,.45)'); X.fillStyle = '#fff4b0'; for (let k = 0; k < 18; k++) X.fillRect(40 + hsh(k, 3, 9) * 240 | 0, 6 + hsh(k, 4, 9) * 60 | 0, 2, 2); } else if (c.flag === 'fail') { X.fillStyle = 'rgba(20,20,40,.35)'; X.fillRect(0, 0, SCW, SCH); } else glow(X, 94, 64, 50); } },
  a_draft: { ch: c => [[80, 43, c.look, 'down']], front(F, c) { fDesk(F, 34, 37, 92); fPage(F, 62, 31, 16, 6, true); fPage(F, 82, 31, 16, 6, c.dk !== 'sty'); for (let k = 0; k < 4; k++) fPage(F, 40, 35 - k, 12, 2); for (let k = 0; k < 4; k++) sBook(F, 108, 34 - k * 3, ['#2a4a7a', '#8a2a2a', '#3a6a3a', '#7a5a2a'][k]); F.line(100, 26, 97, 33, C('#ffffff')); const hi = { lg: [40, '#4a7ad8'], src: [108, '#4aa84a'], sty: [62, '#a85ad8'] }[c.dk] || [62, '#a85ad8']; F.rect(hi[0], 39, 12, 1, C(hi[1])); }, post(X) { glow(X, 160, 60, 60, 'rgba(255,230,170,.25)'); } },
  a_fair: { ch: c => [[80, 43, c.look, 'down']], front(F) { fDesk(F, 40, 37, 80); F.rect(64, 27, 32, 11, C('#fbf4e2')); F.rect(64, 27, 32, 1, SC.gold); F.rect(64, 37, 32, 1, SC.gold); F.rect(64, 27, 1, 11, SC.gold); F.rect(95, 27, 1, 11, SC.gold); F.rect(66, 29, 4, 4, SC.red); F.px(67, 30, SC.gold); for (let k = 29; k < 36; k += 2) F.rect(71, k, 22 - (k % 3) * 2, 1, C('#3a2a1a')); F.disc(104, 35, 2.5, SC.red); F.rect(102, 36, 1, 5, SC.redD); F.rect(105, 36, 1, 4, SC.redD); fCandle(F, 50, 37, 6); }, post(X) { glow(X, 160, 64, 80, 'rgba(255,236,170,.35)'); } },
  a_teach: { back(F) { F.rect(62, 38, 36, 8, C('#8a806e')); F.rect(62, 38, 36, 1, C('#d6ccb8')); F.rect(72, 8, 16, 30, SC.woodD); F.rect(74, 10, 12, 28, SC.wood); F.poly([[70, 8], [80, 1], [90, 8]], SC.woodD); F.rect(70, 8, 20, 1, SC.gold); }, ch: c => [[80, 40, c.look, 'down']], front(F, c) { fHeads(F, 57, c.v + 2); }, post(X) { lightShafts(X, [[40, 20, 18], [262, 20, 18]]); } },
  a_rest: { back(F) { F.rect(40, 32, 76, 4, SC.woodD); F.rect(40, 26, 4, 14, SC.woodD); F.rect(112, 30, 4, 10, SC.woodD); F.rect(44, 28, 68, 5, C('#3a5a8a')); for (let x = 44; x < 112; x += 5) F.px(x, 30, C('#5a7aaa')); F.rect(44, 26, 14, 4, C('#f4ecd8')); F.disc(52, 25, 3.5, C('#d9b48a')); F.rect(49, 21, 7, 2, C('#4a3a2a')); F.disc(78, 27, 6, C('#3a5a8a'), 3); }, ch: () => [], post(X) { X.fillStyle = 'rgba(20,24,60,.45)'; X.fillRect(0, 0, SCW, SCH); lightShafts(X, [[262, 22, 22]], 'rgba(200,210,255,.14)'); X.fillStyle = '#f4f0d0'; X.font = 'bold 12px serif'; X.fillText('z', 124, 40); X.font = 'bold 9px serif'; X.fillText('z', 134, 32); } },
  a_copy: { ch: c => [[80, 43, c.look, 'down']], front(F) { fDesk(F, 40, 37, 80); fPage(F, 60, 30, 14, 7); fPage(F, 78, 30, 14, 7); fBigBook(F, 44, 33, 14, 2); fCoins(F, 100, 36); fCandle(F, 114, 37, 5); }, post(X) { glow(X, 228, 60, 40); } },
};
function oppLook(c) { try { if (c.partner) return npcLook(D(c.partner)); } catch (e) { } return lookOf(['dominican', 'secular', 'franciscan'][c.v % 3], rngOf('opp' + c.v + c.field)); }
function actCanvas(key, c) {
  const A = ACTS[key], b = new PB(SCW, SCH); aBg(b, c.place, c.v, c.night);
  const cv = b.canvas(), X = cv.getContext('2d'); X.imageSmoothingEnabled = false;
  const L = document.createElement('canvas'); L.width = HW; L.height = HH; const LX = L.getContext('2d'); LX.imageSmoothingEnabled = false;
  if (A.back) { const B = new PB(HW, HH); A.back(B, c); LX.drawImage(B.canvas(), 0, 0); }
  (A.ch ? A.ch(c) : []).forEach(([x, y, look, dir]) => drawChar(LX, x, y, look, dir, 0));
  if (A.front) { const F = new PB(HW, HH); A.front(F, c); LX.drawImage(F.canvas(), 0, 0); }
  X.drawImage(L, 0, 0, SCW, SCH);
  if (c.night) { X.fillStyle = 'rgba(14,18,58,.55)'; X.fillRect(0, 0, SCW, SCH); } else if (c.tod === 0) { X.fillStyle = 'rgba(255,220,170,.10)'; X.fillRect(0, 0, SCW, SCH); }
  if (A.post) A.post(X, c);
  vignette(X, .4);
  return cv;
}
function fxCtx() {
  const pk = ENG.inside && LAB_PLACES[ENG.inside.B.type] ? ENG.inside.B.type : 'inn';
  const td = FX.todBefore !== undefined && FX.todBefore !== null ? FX.todBefore : todIdx();
  const c = { tod: td, night: td === 2, place: pk, field: G.p.field, v: timeKey() % 3, flag: FX.flag, partner: FX.partner, dk: FX.draftK, look: playerLookSafe() };
  c.opp = oppLook(c); return c;
}
function actURL(key, c) { return cached(['act', key, c.place, c.field, c.v, c.tod, c.flag, c.partner, c.dk, G.p.name, G.p.rank].join('|'), () => actCanvas(key, c).toDataURL()); }

// どの命令でどの絵を出すか
const CMD_FX = { teach: 'a_teach', pray: 'a_med', confess: 'a_med', observe: 'a_obs', archive: 'a_lectio', greek: 'a_lectio', preach_people: 'sermon', gen_sermon: 'sermon', gen_copy: 'a_copy', bindwork: 'a_copy', drink: 'tavern', heal: 'a_rest', bath: 'a_rest', pilgrim: 'nave', donate: 'nave', rumor: 'tavern', buy_bread: 'shop', medicine: 'shop', oldbook: 'library', arms: 'shop', horse: 'shop' };
function guessFx() {
  const k = FX.cmd, B = ENG.inside && ENG.inside.B;
  const label = k && k.startsWith('npc:') ? k.slice(4) : k && CMD[k] ? CMD[k].label.replace(/（.*?）/g, '') : k === 'gen_copy' ? '写本を書き写す' : k === 'gen_sermon' ? '説教' : '一週間を過ごした';
  return { key: CMD_FX[k] || (B ? (SCENE_OF[B.type] || 'study') : 'study'), title: label };
}

// ---------- 「1週間が経った」カード（数秒で自動で消える） ----------
function fxEl(id) { let e = $('#' + id); if (!e) { e = document.createElement('div'); e.id = id; e.className = 'hidden'; $('#stage').appendChild(e); } return e; }
function showActFx(info, lines, before) {
  const c = fxCtx();
  const url = ACTS[info.key] ? actURL(info.key, c) : sceneURL(info.key);
  FX.last = { url, title: info.title, place: c.place, slot: G.slot };
  afterActionTalk(info.key, c);
  FX.flag = FX.partner = FX.draftK = null; FX.todBefore = null;
  const L = lines.join('\n').split('\n').filter(Boolean);
  const el = fxEl('actfx');
  el.innerHTML = `<div class="afbox"><div class="aftitle">${info.title}</div><div class="afimg"><img class="pix" src="${url}" alt=""></div>
    <div class="afweek"><b>― ${todShift(before)} ―</b><small>${before} → ${dateStr()}</small></div>
    ${L.length ? `<div class="aflines">${L.map((t, k) => `<div class="${k === 0 ? 'h' : ''} ${/ひらめ|発見|受理/.test(t) ? 'hot' : ''}">${t}</div>`).join('')}</div>` : ''}<div class="afskip">クリックで閉じる</div></div>`;
  el.classList.remove('hidden'); el.classList.remove('out'); FX.busy = true;
  el.onclick = endActFx;
  render();
  clearTimeout(FX.timer); FX.timer = setTimeout(endActFx, clamp(1700 + L.length * 380, 1700, 3000));
}
function todShift(before) { const a = before.slice(-1), b = TOD[todIdx()]; return todIdx() === 0 ? `${a} → 次の週の朝` : `${a} → ${b}`; }
const BIG_FX = ['a_lectio', 'a_coll', 'a_quaes', 'a_disp', 'a_obs', 'a_med', 'a_comm', 'a_draft', 'a_fair', 'a_teach'];
// 研究・講義以外は、上に小さく「朝 → 昼」と結果だけ出す
function showTodBanner(lines, before) {
  const el = fxEl('todb'), L = lines.join('\n').split('\n').filter(Boolean);
  el.innerHTML = `<b>${todShift(before)}</b>${L.length ? `<span>${L.slice(0, 2).join('　')}</span>` : ''}`;
  el.classList.remove('hidden'); el.classList.remove('out');
  clearTimeout(FX.btimer); FX.btimer = setTimeout(() => { el.classList.add('out'); setTimeout(() => el.classList.add('hidden'), 300); }, 2200 + L.length * 400);
}
function endActFx() {
  const el = $('#actfx'); clearTimeout(FX.timer);
  if (!el || el.classList.contains('hidden')) return;
  el.classList.add('out'); setTimeout(() => { el.classList.add('hidden'); el.classList.remove('out'); }, 200);
  FX.hold = false; FX.busy = false; nextTalk();
}

// ---------- 顔つきの会話ログ ----------
const AUTHS = ['アウグスティヌス', 'ボエティウス', 'アリストテレス', 'アヴェロエス', 'アヴィセンナ', 'ペトルス・ロンバルドゥス', 'アンセルムス', '偽ディオニュシオス', 'グロステスト', 'マイモニデス', 'キケロ', 'ダマスケヌス'];
function seasonWord() { return ['冬', '冬', '春', '春', '春', '夏', '夏', '夏', '秋', '秋', '秋', '冬'][monthIdx() % 12]; }
function talkFill(s, x = {}) {
  const p = G.p, f = p.field, r = p.research[f];
  const rv = NPCS.filter(d => active(d.id) && d.fields.includes(f) && !N(d.id).disgraced && d.id !== MENTOR[p.route]);
  const M = { N: p.name, F: FIELDS[f].name, T: fieldDone(f) ? FIELDS[f].name : `『${discTitle(f, Math.min(r.found, TOPN - 1))}』`, A: pick(AUTHS), S: seasonWord(), C: CITIES[p.city] ? CITIES[p.city].name : 'この町', U: p.pupil ? p.pupil.name : '弟子', R: rv.length ? pick(rv).name : 'ライバルたち' };
  M.t = M.T.replace(/[『』]/g, '');
  Object.assign(M, x);
  const used = [];
  return s.replace(/\{(\w)\}/g, (_, k) => { if (k === 'A' && !x.A) { const a = pick(AUTHS.filter(n => !used.includes(n))); used.push(a); return a; } return M[k] !== undefined ? M[k] : ''; });
}
function pickFresh(arr) { // 最近使った台詞は避ける
  const fresh = arr.filter(s => !FX.recent.includes(s)); const s = fresh.length ? pick(fresh) : arr.slice().sort((a, b) => FX.recent.indexOf(b) - FX.recent.indexOf(a))[0];
  FX.recent.unshift(s); if (FX.recent.length > 80) FX.recent.pop(); return s;
}
function talkPush(who, text) { if (!G) return; FX.talk.push({ who, text }); }
function say(who, pool, x) { talkPush(who, talkFill(pickFresh(pool), x)); }
const SELF = {
  a_lectio: ['{A}の註解は、読むたびに別の顔を見せる。', '{A}はこの点を{F}の要と見ていたのか……なるほど。', 'この写本、余白の書き込みのほうが本文より面白いな。', '目が疲れた。だが{A}の論がようやく腑に落ちてきた。', '{S}の夜は長い。もう一章だけ読もう。', '同じ箇所を三度読んで、やっと意味がつかめた。', '{T}について、{A}は思ったより慎重だ。', '前の持ち主は、ずいぶん熱心に線を引いたらしい。', '読めば読むほど、知らないことが増えていく。', '{A}と{A}が、同じ一節を正反対に読んでいる……面白い。'],
  a_coll: ['三つの写本で、同じ一文が三通りに書かれている……。', 'この写字生、明らかに居眠りしながら写したな。', '{A}の原文は、どうやらこちらの読みが正しい。', '一語の違いで、論の向きがまるで変わってしまう。', 'インクの染みかと思えば、削られた古い文字だった。', '目がかすむ。だが、この一行の正しい形はつかんだ。', 'この写本は{C}の修道院から来たらしい。誤りの癖でわかる。'],
  a_quaes: ['「{t}は成り立つか？」――まず反対の側から考えてみよう。', '異論その一、その二、その三……反対者の立場で考えると見えてくる。', '問いを立てるのは易しい。よい問いを立てるのが難しい。', 'この問いをぶつけたら、討論の相手はどう返すだろう。', 'もし{A}が反対の立場なら、どこを突いてくるか……。', '壁の紙がまた増えた。だが問いの形は見えてきた。'],
  a_disp: ['「異論に答えて言う」――今日は言葉がよく出た。', '相手の区別立てにはひやりとした。あそこをもっと固めねば。', '学生の一人が鋭い質問をした。名を覚えておこう。', '負けはしなかったが、勝ったとも言えないな。', '声を張りすぎて喉が痛い。だが論は前に進んだ。', '{A}を持ち出されて、一瞬言葉に詰まった。次は備えておこう。'],
  a_obs3: ['天は本当に完全な円を描いているのだろうか。', '落ちる石は、落ちるほど速くなるように見える。', '星の位置が表と合わない。表のほうが間違っているのでは？', '{S}の夜空は澄んでいる。観測にはもってこいだ。'],
  a_obs4: ['光は、ガラスを抜けると色に分かれる……！', '虹は、雲の中の水滴の仕業ではないか。', '目で見たものは、書物より雄弁だ。', '鏡の角度を変えると、像がこんなにも歪むとは。'],
  a_obs: ['観察で確かめられることは、思ったより少ないな。', 'この分野で目に頼るのは、少し的外れだったかもしれない。', '薬草の効き目なら確かめられるが、魂は目に見えない……。'],
  a_med: ['主よ、私の知性を照らしたまえ。', '静けさの中で、絡まった論が少しずつほどけていく。', '祈りのあとは、なぜか論の筋がよく見える。', '{A}も、こうして祈りの中で考えたのだろうか。', '鐘の音が聞こえる。心が澄んでいく。'],
  a_found: ['できた……！ {T}――これは、新しい。', '書き終えた。手が震えている。', '書き上げた！ だがまだ荒い。磨かねばならない。', 'ついに形になった。誰かに先を越される前に、仕上げなければ。'],
  a_fail: ['だめだ、論が途中で崩れる。', '三日書いて、三日分を捨てた。', 'どこかで前提を取り違えている……。', '書くほどに、論の穴が見えてくる。'],
  a_lg: ['この推論、前提がひとつ抜けている。', '三段論法の形に直したら、ずっとすっきりした。', '反論を先回りして潰しておこう。審査員は意地が悪い。'],
  a_src: ['{A}の該当箇所を引いておけば、反論はしにくくなる。', '典拠を一つ足すたびに、審査員の顔が浮かぶ。', '{A}を引くか、{A}を引くか……どちらが受けがいいだろう。'],
  a_sty: ['同じことを言うのに、こんなに言い方があるとは。', '冗長な一節を削った。半分の長さで倍伝わる。', '声に出して読むと、つかえる所がよくわかる。'],
  a_fair: ['一字一字、丁寧に。これが私の名で世に出る。', '頭文字に朱を入れた。なかなかの出来栄えだ。', '清書を終えた。あとは学会で戦うのみ。'],
  a_teach: ['学生たちの目が輝いていた。教えるのは学ぶことでもある。', '「先生、それは{A}と矛盾しませんか」――いい質問だった。', '講義の途中で、自分の論の穴に気づいてしまった。', '居眠りしている学生がいた。私の話がつまらないのか……。'],
  a_rest: ['よく眠った。頭が軽い。', '休むのも仕事のうちだ。', '夢の中でまで討論していた気がする。'],
  a_copy: ['他人の本を写すのも、悪くない勉強だ。', '指が墨で真っ黒だ。だが今週の宿代は稼げた。'],
  gen: ['一週間があっという間に過ぎた。', '{S}の風が身にしみる。', '{C}の鐘が、また一週の終わりを告げている。', 'さて、次は何をしよう。'],
  ins: ['……待てよ。そうか、そういうことか！', '湯につかっていたら、急に答えが降りてきた！', 'ひらめいた！ {A}の言っていたのは、このことだったのか。'],
  tired: ['体が重い……少し休んだほうがいいかもしれない。', '咳が止まらない。無理をしすぎたか。'],
  poor: ['財布が軽い。写本の仕事でも探さねば。', 'パンを買うのもためらう懐具合だ。'],
  ready: ['講読も論証も揃った。註解を書く時だ！', 'もう書ける。筆をとろう。'],
};
const MENT = {
  gen: ['{N}よ、焦るな。真理は逃げはせぬ。だがライバルは待ってくれぬぞ。', '本ばかり読んでいても、論は鍛えられぬ。討論の場に出よ。', '問いを立てずに討論するのは、剣を持たずに戦場に出るようなものだ。', '道具はよく選べ。合わぬ本を置いても灯り代がかさむだけだ。', '{F}は奥が深い。一つ解けば、次の問いが待っておる。', '学問の場所も大事だ。図書館なら読む、大学なら論じる。使い分けよ。'],
  ready: ['材料は揃ったようだな。今こそ註解を書くがよい。', '読みも論も足りておる。なぜ書かぬ？', '迷うな、{N}。書けば形になる。', 'これ以上ためこんでも、論は古くなるだけだぞ。註解を書け。', '{t}の答え、もう見えておるのだろう？'],
  found: ['見事だ、{N}。だが草稿のまま出すでないぞ。磨いて、清書してからだ。', 'よくやった。その発見、荒削りのまま世に出すのは惜しい。'],
  threat: ['{R}が同じ問いを追っていると聞く。推敲もほどほどにせよ。', 'いつまで磨いている。完璧を待てば、先を越されるぞ。'],
  thin: ['典拠の薄い論文は、審査で叩かれる。{A}くらいは引いておけ。'],
  susp: ['近ごろ審問官がお前の名を口にしているそうだ。言葉に気をつけよ。'],
  sick: ['顔色が悪いぞ。学問は長い道のりだ、体をいとえ。'],
  ok: ['受理されたか。よくやった。だが慢心するでないぞ。', 'お前の名が、少しずつ学者たちの口にのぼり始めたな。'],
  ng: ['却下か。だが審査員の指摘は宝だ。磨き直せ。', '落ち込むな。私も若いころは何度も突き返されたものだ。'],
};
const PUP = ['先生、{A}の該当箇所を書き抜いておきました。', '先生、今週は写本を二冊借りてきました。', '先生の問い、私なりに考えてみたのですが……やはり分かりません！', '先生、インクが切れそうです。', '学生たちが、先生の講義をまた聞きたいと言っていました。', '先生、{R}の弟子が、うちの研究を探りに来ていましたよ。', '昨夜、先生の寝言で目が覚めました……「異論に答えて言う」と。', '先生、この註解、私が清書してもいいですか？', '{C}の写本商が、新しい本が入ったと言っていました。'];
const BOAST = {
  church: ['教会の教えに沿った正しい論だ。誰にも異は唱えさせぬ。', '神の御心にかなう論文を、また一つ世に出せた。'],
  harmony: ['信仰と理性は矛盾しない。この論文がその証だ。', 'アリストテレスと聖書、両方の名において書いた。'],
  separate: ['理性はもはや神学の侍女ではない。これを読めば分かる。', '古い権威は役に立たん。私は自分の頭で考えた。'],
  reform: ['腐った教会に、この論文を突きつけてやる。', '真理は、誰の許しもいらない。'],
  secular: ['学者の論も、使いようによっては国の役に立つ。'],
};
const REACT = ['{P}め……。あの論は{A}の焼き直しにすぎん。', '{P}の論文を読んだ。区別立てが甘い。私なら三行で崩せる。', '{P}が先に出したか……。いや、私の論のほうが深い。', '{P}の新しい論文、悔しいが見事だ。', '{P}の論は危うい。いずれ教会が黙っていまい。', '{P}は私の講義を盗み聞きしていたのではないか？', '{P}の論文だと？ あれは私が十年前に言ったことだ。'];
const ONPLAYER = { foe: ['{N}の論文だと？ 審査員の目は節穴か。', '{N}……若造が、なかなかやるではないか。', '{N}の論は危険だ。誰かが止めねばならん。'], ally: ['{N}殿の論文、拝読した。見事な論証だ。', '{N}殿の論で、{F}の見通しがずいぶん良くなった。'] };
const CHAT = ['{F}の研究も大詰めだ。{N}殿には負けぬ。', '{N}という学者が{F}を研究しているらしいな。面白い。', '近ごろ{C}の写本商が高い値をつけおる。', '次の討論会では、私が主役だ。', '{S}は筆が進む。今年こそ大きな論文を出してみせる。'];

function afterActionTalk(key, c) {
  const p = G.p, f = p.field, mid = MENTOR[p.route], ment = mid && active(mid) && !N(mid).disgraced, flag = c.flag;
  let n = 0; const S = (pool, x) => { say(null, pool, x); n++; }, Mt = pool => { if (ment) { say(mid, pool); n++; } else S(SELF.gen); };
  const quiet = !flag && !(key === 'a_disp' && c.partner) && chance(.45);
  if (quiet) { if (chance(.08)) { const rv = NPCS.filter(d => active(d.id) && !N(d.id).disgraced && d.fields.includes(f) && d.id !== mid && scholar(d.id)); if (rv.length) say(pick(rv).id, CHAT); } return; }
  if (flag === 'insight') S(SELF.ins);
  if (key === 'a_comm') { if (flag === 'found') { S(SELF.a_found); Mt(MENT.found); } else if (flag === 'fail') S(SELF.a_fail); }
  else if (key === 'a_disp' && c.partner && chance(.6)) { say(c.partner, ['{N}殿、今日の反論はなかなか手ごわかったぞ。', 'あなたの区別立ては見事だ。だが次は私が崩してみせよう。', 'よい討論だった。また語り合おう。']); n++; }
  else if (key === 'a_draft') { const d = curDraft(); const th = d && draftThreat(d[0], d[1]).filter(x => x[1] > 55); if (th && th.length && chance(.6)) Mt(MENT.threat.map(s => s.replace('{R}', th[0][0].name))); else S(SELF['a_' + (c.dk || 'lg')]); }
  if (!n) {
    const roll = Math.random();
    if (p.pupil && roll < .22) { say('pupil', PUP); n++; }
    else if (ment && roll < .45 && !(resReady(f) && FX.saidReady > G.slot - 3)) { if (resReady(f)) FX.saidReady = G.slot; Mt(resReady(f) ? MENT.ready : p.susp >= 50 ? MENT.susp : p.health < 30 ? MENT.sick : MENT.gen); }
    else S(SELF[key === 'a_obs' ? (f === 3 ? 'a_obs3' : f === 4 ? 'a_obs4' : 'a_obs') : key] || SELF.gen);
  }
  // 状況に応じたひとこと（ときどき）
  if (n < 2 && chance(.3)) { if (p.health < 30) S(SELF.tired); else if (p.money < 8) S(SELF.poor); else if (resReady(f) && key !== 'a_comm') S(SELF.ready); }
  // ライバルの近況（ときどき）
  if (chance(.12)) { const rv = NPCS.filter(d => active(d.id) && !N(d.id).disgraced && d.fields.includes(f) && d.id !== mid && scholar(d.id)); if (rv.length) say(pick(rv).id, CHAT); }
}
function talkRivalPub(id, f, i, sl) {
  if (!G || FX.rivalSlot === G.slot) return; FX.rivalSlot = G.slot;
  const d = D(id), title = `『${FIELDS[f][sl][i][0]}』`;
  const foes = NPCS.filter(o => o.id !== id && active(o.id) && !N(o.id).disgraced && o.fields.includes(f) && o.stance !== d.stance && scholar(o.id));
  if (foes.length && chance(.55)) say(pick(foes).id, REACT, { P: d.name });
  else talkPush(id, `${title}――${talkFill(pickFresh(BOAST[d.stance] || BOAST.secular))}`);
}
function talkReview(f, i, ok) {
  const p = G.p, mid = MENTOR[p.route];
  if (ok) {
    const sl = slant(), foeSt = sl === 's' ? ['church', 'harmony'] : ['separate', 'reform'];
    const pool = NPCS.filter(d => active(d.id) && !N(d.id).disgraced && scholar(d.id) && d.fields.includes(f) && d.id !== mid);
    const foe = pool.filter(d => foeSt.includes(d.stance)), ally = pool.filter(d => !foeSt.includes(d.stance));
    if (foe.length && chance(.6)) say(pick(foe).id, ONPLAYER.foe); else if (ally.length) say(pick(ally).id, ONPLAYER.ally);
    if (active(mid) && chance(.5)) say(mid, MENT.ok);
  } else { say(null, ['……悔しい。だが、どこが弱かったかは分かった。', '審査員の顔が忘れられない。次は黙らせてみせる。']); if (active(mid)) say(mid, MENT.ng); }
}
function nextTalk() {
  if (!G || G.over) return;
  const t = FX.talk.shift(); const el = fxEl('talk');
  if (!t) { el.classList.add('hidden'); FX.busy = false; flushQ(); return; }
  FX.busy = true;
  const name = t.who === null ? G.p.name : t.who === 'pupil' ? `弟子 ${G.p.pupil ? G.p.pupil.name : ''}` : D(t.who).name;
  const face = t.who === null ? portraitHTML(null, 92, 108) : t.who === 'pupil' ? `<div class="portrait" style="width:92px;height:108px"><div class="ph">弟</div></div>` : portraitHTML(t.who, 92, 108);
  el.innerHTML = `<div class="tkwrap"><div class="tkbub">${t.text}</div><div class="tkme"><div class="tkframe">${face}</div><div class="tkname">${name.replace('・', '・<br>')}</div></div><div class="tknext">${FX.talk.length ? `あと${FX.talk.length}` : ''} ▶</div></div>`;
  el.classList.remove('hidden'); el.onclick = nextTalk;
  log(`${name}「${t.text}」`);
}

// ---------- 既存の仕組みにつなぐ ----------
const _actFx = act;
act = function (days, fn) {
  if (FX.inAct || !G) return _actFx(days, fn);
  FX.inAct = true; FX.collect = []; const before = dateStr(); FX.todBefore = todIdx();
  try { fn(); } finally { FX.inAct = false; }
  const lines = FX.collect; FX.collect = null;
  FX.hold = true;
  advance(days);
  if (G.over) { FX.hold = false; return; }
  const info = FX.next || guessFx(); FX.next = null; FX.cmd = null;
  if (BIG_FX.includes(info.key)) showActFx(info, lines, before);
  else { FX.hold = false; FX.flag = FX.partner = FX.draftK = null; FX.todBefore = null; showTodBanner(lines, before); render(); flushQ(); }
};
const _toastFx = toast;
toast = function (m) { if (FX.collect) FX.collect.push(m); else _toastFx(m); };
const _flushFx = flushQ;
flushQ = function () {
  if (FX.hold || FX.busy) return;
  if (FX.talk.length && $('#modal').classList.contains('hidden')) return nextTalk();
  _flushFx();
};
const _restFx = rest;
rest = function () { FX.next = { key: 'a_rest', title: '休む' }; _restFx(); };
const _genFx = genCmd;
genCmd = function (k) { FX.cmd = 'gen_' + k; _genFx(k); };
const _uiBlockFx = uiBlocking;
uiBlocking = function () { return FX.busy || _uiBlockFx(); };
// 時間のかからない命令で状態が変わったとき（pendTick）も絵を出す
pendTick = function () {
  if (!PEND || !G) return; if (!$('#modal').classList.contains('hidden') || Q.length || FX.busy) return;
  const P = PEND; PEND = null;
  if (!G.over && timeKey() === P.slot && snapP() !== P.snap) { const b = dateStr(); advance(10); FX.cmd = null; if (!G.over) showTodBanner([], b); }
};
addEventListener('keydown', e => {
  if (!FX.busy) return;
  const k = e.key.toLowerCase();
  if (['enter', ' ', 'e', 'escape'].includes(k)) { e.preventDefault(); if ($('#actfx') && !$('#actfx').classList.contains('hidden')) endActFx(); else if ($('#talk') && !$('#talk').classList.contains('hidden')) nextTalk(); }
  e.stopImmediatePropagation();
}, true);
