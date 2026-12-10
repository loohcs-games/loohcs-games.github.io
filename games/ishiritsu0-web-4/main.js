/* 画面・入力・タブの管理 */
(function () {
  var canvas = document.getElementById('c');
  var ctx = canvas.getContext('2d');
  var UI_BOTTOM = 84;
  var TOYS = { slime: SlimeToy, bubble: BubbleToy, memory: MemoryToy, popit: PopitToy };
  var current = 'slime';
  var W = 0, H = 0, dpr = 1, maxDpr = 2;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    // 画面がまだ極端に小さい（読みこみ直後など）ときは、おもちゃを作らない
    if (W > 60 && H - UI_BOTTOM > 60) for (var k in TOYS) TOYS[k].resize(W, H, UI_BOTTOM);
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---- はじめの画面: ここで音を使えるようにする（iPhone はタップしないと音が出ない） ---- */
  var start = document.getElementById('start');
  function begin(e) {
    if (e && e.target.closest && e.target.closest('a')) return;   // 中のリンクはふつうに開く
    AudioEngine.unlock();
    start.classList.add('gone');
    if (e) e.preventDefault();
  }
  start.addEventListener('click', begin);
  start.addEventListener('touchend', begin);

  /* ---- 拡大・ダブルタップ拡大を止める（iPhone の Safari は viewport の指定だけでは止まらない） ---- */
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); });
  document.addEventListener('touchmove', function (e) { if (e.touches.length > 1 || e.target === canvas) e.preventDefault(); }, { passive: false });

  /* ---- 入力（マウス・タッチ・複数の指） ---- */
  var lastMove = { x: 0, y: 0, t: 0 };
  function pos(e) { var r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

  canvas.addEventListener('pointerdown', function (e) {
    AudioEngine.unlock();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    var p = pos(e), strength;
    if (e.pointerType === 'mouse' || e.pointerType === 'pen' && !e.pressure) {
      var dt = performance.now() - lastMove.t, sp = 0;
      if (dt < 120 && dt > 0) sp = Math.hypot(p[0] - lastMove.x, p[1] - lastMove.y) / dt * 1000;
      strength = 0.35 + Math.min(0.65, sp / (TUNING.slime.slapSpeed * 1.6));
      if (sp > TUNING.slime.slapSpeed) strength = Math.max(strength, 0.7);
    } else {
      // タッチ: 筆圧があれば使う。なければふつうの強さ
      strength = (e.pressure > 0 && e.pressure !== 0.5) ? 0.3 + e.pressure * 0.7 : 0.5;
    }
    TOYS[current].pointerDown(e.pointerId, p[0], p[1], { strength: strength });
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', function (e) {
    var p = pos(e);
    lastMove.x = p[0]; lastMove.y = p[1]; lastMove.t = performance.now();
    TOYS[current].pointerMove(e.pointerId, p[0], p[1]);
  });
  function up(e) { TOYS[current].pointerUp(e.pointerId); }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ---- タブ ---- */
  var tabs = document.querySelectorAll('.tab');
  Array.prototype.forEach.call(tabs, function (b) {
    b.addEventListener('click', function () {
      AudioEngine.unlock();
      var name = b.getAttribute('data-toy');
      if (!TOYS[name] || name === current) return;
      TOYS[current].deactivate();
      current = name;
      if (TOYS[name].activate) TOYS[name].activate();
      Array.prototype.forEach.call(tabs, function (t) { t.classList.toggle('on', t === b); });
    });
  });

  /* ---- 音量 ---- */
  var vol = document.getElementById('vol');
  var saved = null;
  try { saved = localStorage.getItem('squeeze-vol'); } catch (e) {}
  vol.value = saved !== null ? saved : TUNING.audio.volume;
  AudioEngine.setVolume(parseFloat(vol.value));
  vol.addEventListener('input', function () {
    AudioEngine.setVolume(parseFloat(vol.value));
    try { localStorage.setItem('squeeze-vol', vol.value); } catch (e) {}
  });

  /* ---- ループ ---- */
  var last = performance.now(), slowAvg = 1 / 60, frames = 0;
  function frame(now) {
    var dt = (now - last) / 1000; last = now;
    if (!(dt > 0)) dt = 0;          // 最初のフレームは時刻がさかのぼることがある（マイナスだと計算がこわれる）
    if (dt > 0.1) dt = 0.1;
    // 重い端末では自動で描く細かさを下げる（カクつき対策）
    if (dt < 0.25) { slowAvg += (dt - slowAvg) * 0.05; }
    if (++frames > 90 && slowAvg > 1 / 42 && maxDpr > 1) { maxDpr = 1; resize(); }
    var toy = TOYS[current];
    requestAnimationFrame(frame);   // 先に次を予約（万一エラーが出ても止まらないように）
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    try { if (dt > 0) toy.update(dt); toy.draw(ctx); } catch (err) { if (!frame.warned) { frame.warned = true; console.error(err); } }
  }
  requestAnimationFrame(frame);
  window.squeeze = { toys: TOYS, get current() { return current; } };
})();
