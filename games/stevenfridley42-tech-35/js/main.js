'use strict';
(function () {
  const cv = document.getElementById('view'), ctx = cv.getContext('2d');
  UI.ctx = ctx;
  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    VIEW.w = window.innerWidth; VIEW.h = window.innerHeight;
    cv.width = VIEW.w * DPR; cv.height = VIEW.h * DPR; cv.style.width = VIEW.w + 'px'; cv.style.height = VIEW.h + 'px';
  }
  function centerOn(u, v, z = 0) { const p = [(u - v) * TW / 2 * Cam.z, ((u + v) * TH / 2 - z * ZS) * Cam.z]; Cam.x = VIEW.w / 2 - p[0]; Cam.y = VIEW.h / 2 - p[1]; }

  function start() {
    resize();
    buildTextures(); buildSprites(); buildPolys(); genWorldDeco(); makeThumbs(); buildMini(); makeFaces();
    const loaded = load();
    if (!loaded) { newGame(); UI.paused = true; }
    if (!G.prio) G.prio = ['food', 'build', 'craft', 'care', 'pyramid'];
    LIFE.init();
    buildTop(); buildMenu(); updateTop(); if (loaded) { if (G.tutOn) calcSpots(); renderTut(); }
    Cam.z = 1; centerOn(26, 30, 0.5);
    if (loaded) { for (const l of G.log.slice(-5)) UI.onLog(l.text, l.kind === 'big' ? 'info' : l.kind); log('つづきから始めた。'); }
    document.getElementById('loading').style.display = 'none';
    requestAnimationFrame(loop);
    if (!loaded) MOVIE.play((c) => { applyVow(c); startTutorial(); });
  }

  let last = performance.now(), acc = 0, uiT = 0, miniT = 0;
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!UI.paused) {
      acc += dt * G.speed;
      let n = 0; while (acc >= DAY_SEC && n < 24 && !UI.paused) { simDay(); acc -= DAY_SEC; n++; }
      if (n >= 24) acc = 0;
      FX.time += dt;
    }
    keyPan(dt);
    if (UI.camTo) {
      const [cu, cv2] = S2W(VIEW.w / 2, VIEW.h / 2, UI.camTo[2] || 0), k = Math.min(1, dt * 4);
      const nu = lerp(cu, UI.camTo[0], k), nv = lerp(cv2, UI.camTo[1], k);
      centerOn(nu, nv, UI.camTo[2] || 0);
      if (Math.hypot(nu - UI.camTo[0], nv - UI.camTo[1]) < 0.05) UI.camTo = null;
    }
    clampCam();
    LIFE.update(dt);
    drawFrame(ctx, VIEW.w, VIEW.h);
    uiT += dt; miniT += dt;
    if (uiT > 0.25) { uiT = 0; updateTop(); tutCheck(); villCheck(); advCheck(); }
    if (miniT > 0.6) { miniT = 0; drawMini(); if (!UI.holdPanel) renderPanel(); }
    requestAnimationFrame(loop);
  }

  function clampCam() {
    const [u, v] = S2W(VIEW.w / 2, VIEW.h / 2, 0);
    const cu = clamp(u, -30, MAP_W + 30), cv2 = clamp(v, -30, MAP_H + 30);
    if (cu !== u || cv2 !== v) centerOn(cu, cv2);
  }
  // ===== 入力 =====
  const keys = {};
  function keyPan(dt) {
    const s = 700 * dt;
    if (keys.ArrowLeft || keys.a) Cam.x += s; if (keys.ArrowRight || keys.d) Cam.x -= s;
    if (keys.ArrowUp || keys.w) Cam.y += s; if (keys.ArrowDown || keys.s) Cam.y -= s;
  }
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    keys[e.key] = true;
    if (e.key === 'Escape') { if (UI.place) cancelPlace(); else closePanel(); }
    if (e.key === ' ') { e.preventDefault(); setSpeed(UI.paused ? G.speed : 0); }
    const sp = { '1': 1, '2': 2, '3': 4, '4': 8, '5': 16 }[e.key]; if (sp) setSpeed(sp);
  });
  window.addEventListener('keyup', (e) => { keys[e.key] = false; });
  window.addEventListener('resize', resize);

  let drag = null;
  cv.addEventListener('pointerdown', (e) => {
    if (e.button === 2) { cancelPlace(); return; }
    drag = { x: e.clientX, y: e.clientY, cx: Cam.x, cy: Cam.y, moved: false }; UI.camTo = null;
    cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener('pointermove', (e) => {
    if (UI.place) { const t = pickTile(e.clientX, e.clientY); const d = B[UI.place.type]; UI.place.tu = t[0] - Math.floor((d.w - 1) / 2); UI.place.tv = t[1] - Math.floor((d.h - 1) / 2); }
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
      if (drag.moved && (!UI.place || e.buttons === 4 || e.shiftKey || true)) { Cam.x = drag.cx + dx; Cam.y = drag.cy + dy; }
    }
  });
  cv.addEventListener('pointerup', (e) => {
    const d = drag; drag = null; if (!d || d.moved) return;
    if (UI.place) {
      const pl = UI.place, t = pickTile(e.clientX, e.clientY), bd = B[pl.type];
      pl.tu = t[0] - Math.floor((bd.w - 1) / 2); pl.tv = t[1] - Math.floor((bd.h - 1) / 2);
      const r = canPlace(pl.type, pl.tu, pl.tv);
      if (!r.ok) { hint('置けません：' + r.why); return; }
      placeBuilding(pl.type, pl.tu, pl.tv);
      tutCheck(); assignJobs();
      return;
    }
    // 選ぶ
    const [u, v, fu, fv] = pickTile(e.clientX, e.clientY);
    const id = (u >= 0 && v >= 0 && u < MAP_W && v < MAP_H) ? G.occ[v * MAP_W + u] : 0;
    if (id) { const b = G.bld.find(x => x.id === id); UI.sel = b; openPanel('bld', b); UI.sel = b; return; }
    if (u >= PYR.u0 - 1 && u < PYR.u0 + PYR.size + 1 && v >= PYR.v0 - 1 && v < PYR.v0 + PYR.size + 4) { openPanel('pyramid'); return; }
    // ピラミッドの上の方をクリックしたとき
    const h = pyrHeightNow(); if (h > 0) { const [pu, pv] = S2W(e.clientX, e.clientY, 1 + h * 0.5); if (pu >= PYR.u0 && pu < PYR.u0 + PYR.size && pv >= PYR.v0 && pv < PYR.v0 + PYR.size) { openPanel('pyramid'); return; } }
    closePanel();
  });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('wheel', (e) => {
    e.preventDefault();
    const [u, v] = S2W(e.clientX, e.clientY, 0);
    Cam.z = clamp(Cam.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12), 0.25, 2.4);
    const p = [(u - v) * TW / 2 * Cam.z, ((u + v) * TH / 2) * Cam.z];
    Cam.x = e.clientX - p[0]; Cam.y = e.clientY - p[1]; UI.camTo = null;
  }, { passive: false });

  const panel = document.getElementById('panel');
  panel.addEventListener('pointerdown', () => { UI.holdPanel = true; });
  window.addEventListener('pointerup', () => { setTimeout(() => { UI.holdPanel = false; }, 50); });
  panel.addEventListener('click', panelClick);
  panel.addEventListener('change', panelClick);
  document.getElementById('closePanel').onclick = closePanel;
  document.getElementById('advisor').addEventListener('click', (e) => {
    const ad = e.target.closest('[data-adv]'); if (ad) { advClose(ad.dataset.adv === 'off'); return; }
    const a = e.target.dataset.tut; if (!a) return;
    if (a === 'next') tutNext();
    if (a === 'skip' && confirm('説明をやめますか？（メニューからいつでもやり直せます）')) stopTutorial();
  });
  document.getElementById('mini').addEventListener('click', (e) => {
    const c = e.target, r = c.getBoundingClientRect(), x = (e.clientX - r.left) * c.width / r.width, y = (e.clientY - r.top) * c.height / r.height;
    const s = c.width / (MAP_W + MAP_H); const X = (x - c.width / 2) / s, Y = (y - 2) / (s / 2);
    const u = (X + Y) / 2, v = (Y - X) / 2; centerOn(u, v);
  });
  document.getElementById('menuBtn').onclick = () => {
    const m = document.getElementById('sysmenu'); m.style.display = m.style.display === 'block' ? 'none' : 'block';
  };
  document.getElementById('sysmenu').onclick = (e) => {
    const a = e.target.dataset.sys; if (!a) return;
    if (a === 'save') { save(); toast('記録した。'); }
    if (a === 'new' && confirm('はじめからやり直しますか？（いまの記録は消えます）')) { localStorage.removeItem(SAVE_KEY); location.reload(); }
    if (a === 'help') document.getElementById('help').style.display = 'block';
    if (a === 'tut') { cancelPlace(); closePanel(); if (advCur) advClose(); startTutorial(); }
    if (a === 'adv') { advInit(); G.adv.on = !G.adv.on; toast(G.adv.on ? 'ヘミウヌの助言：出す' : 'ヘミウヌの助言：出さない'); }
    if (a === 'movie') { const was = UI.paused; UI.paused = true; MOVIE.play(() => { UI.paused = was; }, true); }
    document.getElementById('sysmenu').style.display = 'none';
  };
  document.getElementById('help').onclick = () => { document.getElementById('help').style.display = 'none'; };
  window.addEventListener('beforeunload', () => save());
  setTimeout(start, 30);
})();
