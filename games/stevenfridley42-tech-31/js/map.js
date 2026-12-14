// ===== 土台：入力・描画ループ（地図と町の切り替え） =====
const VW = 1280, VH = 800;
const ROADS = [['paris', 'oxford'], ['oxford', 'london'], ['london', 'paris'], ['paris', 'cologne'], ['paris', 'avignon'], ['paris', 'basel'], ['avignon', 'montpellier'], ['montpellier', 'toledo'],
  ['toledo', 'salamanca'], ['avignon', 'bologna'], ['bologna', 'florence'], ['florence', 'rome'], ['rome', 'naples'], ['bologna', 'venice'], ['venice', 'vienna'], ['basel', 'constance'],
  ['constance', 'munich'], ['basel', 'mainz'], ['mainz', 'cologne'], ['mainz', 'wittenberg'], ['munich', 'vienna'], ['munich', 'prague'], ['prague', 'wittenberg'], ['prague', 'krakow'],
  ['vienna', 'krakow'], ['krakow', 'marienburg'], ['wittenberg', 'marienburg'], ['vienna', 'constantinople'], ['constance', 'bologna']];
const ENG = { mode: 'world', keys: {}, target: null, t: 0, satData: null, town: null, towns: {}, dir: 'down', walk: 0, moving: false, km: 0, prompt: null, movedTotal: 0, pos: { x: 0, y: 0 }, lastSeaWarn: 0, sea: false };
const cv = document.getElementById('view');
const ctx = cv.getContext('2d');
const LR = document.createElement('canvas'); LR.width = AW; LR.height = AH;
const lx = LR.getContext('2d'); lx.imageSmoothingEnabled = false;

// 衛星画像は地形づくりの材料としてだけ使う
(function loadSat() {
  const img = new Image(); img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const c = document.createElement('canvas'); c.width = Math.round(5668 / 4); c.height = Math.round(3800 / 4);
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height);
      ENG.satData = { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data };
    } catch (e) { console.warn('terrain unavailable', e); }
  };
  img.src = IMG.satellite;
})();

addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  ENG.keys[k] = true;
  if (typeof onHotkey === 'function') onHotkey(k, e);
});
addEventListener('keyup', e => { ENG.keys[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { ENG.keys = {}; });
cv.addEventListener('mousedown', e => {
  if (!G || uiBlocking()) return;
  const r = cv.getBoundingClientRect();
  const ax = (e.clientX - r.left) * AW / r.width, ay = (e.clientY - r.top) * AH / r.height;
  if (ENG.mode === 'world') worldClick(ax, ay); else if (ENG.inside) roomClick(ax, ay); else townClick(ax, ay);
});

function playerLook() {
  const p = G.p; let k = p.order;
  if (p.route === 'church') k = p.rank >= 5 ? 'pope' : p.rank >= 4 ? 'cardinal' : p.rank >= 3 ? 'bishop' : p.order;
  const L = lookOf(k, rngOf('me' + p.name));
  L.skin = '#f2c9a0'; L.hair = '#4a3020';
  return L;
}
function interact() {
  const pr = ENG.prompt; if (!pr || uiBlocking()) return;
  if (pr.type === 'city') enterTown(pr.id);
  else if (pr.type === 'door') enterBuilding(pr.B);
  else if (pr.type === 'obj') useObj(pr.o);
  else if (pr.type === 'staff') talkStaff(pr.s);
  else if (pr.type === 'exit') leaveBuilding();
  else if (pr.type === 'npc') openNpc(pr.id);
  else if (pr.type === 'gate') exitTown();
}
function drawPrompt(M) {
  if (!ENG.prompt || uiBlocking()) return;
  const txt = ENG.prompt.text; M.font = 'bold 19px "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif'; M.textAlign = 'left';
  const w = M.measureText(txt).width + 70, x = VW / 2 - w / 2, y = VH - 168;
  M.fillStyle = 'rgba(58,36,20,.9)'; rr(M, x, y, w, 42, 21); M.fill();
  M.fillStyle = '#fff6dc'; rr(M, x + 8, y + 7, 28, 28, 8); M.fill(); M.fillStyle = '#7a4a2a'; M.textAlign = 'center'; M.fillText('E', x + 22, y + 28);
  M.fillStyle = '#fff6dc'; M.textAlign = 'left'; M.fillText(txt, x + 46, y + 28);
}

// タイトル画面の背景（夕暮れの町）
const TITLE = { town: null, t: 0 };
function drawTitleBg() {
  if (!TITLE.town) { TITLE.town = townLayout('paris'); TITLE.town.g = townGround(TITLE.town); TITLE.town.npcs = []; }
  const keep = ENG.town; ENG.town = TITLE.town; TV.tod = 2; TV.noPlayer = true;
  TITLE.t += 1 / 60;
  const t = TITLE.town; t.walkers.forEach(w => stepWalkerT(t, w, 1 / 60, 1.2));
  const s = townIso(TC + Math.sin(TITLE.t * .05) * 7, TC - 3 + Math.cos(TITLE.t * .04) * 6); TV.cam = [s[0] - AW / 2, s[1] - AH / 2];
  drawTown(lx);
  TV.tod = undefined; TV.noPlayer = false; ENG.town = keep;
}

let lastT = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; ENG.t += dt;
  lx.imageSmoothingEnabled = false;
  const titleOn = !$('#title').classList.contains('hidden');
  if (G && !titleOn) {
    if (!G.over) {
      if (G.p.inTown && (ENG.mode !== 'town' || !ENG.town || ENG.town.id !== G.p.city)) enterTown(G.p.city);
      if (!G.p.inTown && ENG.mode === 'town') { ENG.mode = 'world'; const [x, y] = ll2w(G.p.lon, G.p.lat); ENG.pos = { x, y }; WV.cam = [x - AW / 2, y - AH / 2]; }
      if (!uiBlocking()) { if (ENG.mode === 'world') updateWorld(dt); else if (ENG.inside) updateRoom(dt); else updateTown(dt); }
    }
    if (ENG.mode === 'world') drawWorld(lx); else if (ENG.inside) drawRoom(lx); else if (ENG.town) drawTown(lx);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(LR, 0, 0, VW, VH);
    if (ENG.mode === 'world') drawWorldLabels(ctx); else if (ENG.inside) drawRoomLabels(ctx); else if (ENG.town) drawTownLabels(ctx);
    drawPrompt(ctx);
    if (typeof tutTick === 'function' && !G.over) tutTick();
    if (typeof hudTick === 'function') hudTick();
    if (typeof pendTick === 'function') pendTick();
  } else {
    drawTitleBg(); ctx.imageSmoothingEnabled = false; ctx.drawImage(LR, 0, 0, VW, VH);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
