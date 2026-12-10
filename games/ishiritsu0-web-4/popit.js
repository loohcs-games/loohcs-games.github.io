/* ポップイット。押すとポコッと裏返る。全部裏返したら盤ごと裏返す。数字は config.js */
const PopitToy = (function () {
  var T = TUNING.popit, SND = T.sound;
  var W = 0, H = 0, Hc = 0, cols = 0, rows = 0, cell = 60, r = 24;
  var bumps = [], ptrs = {}, panel = { x: 0, y: 0, w: 0, h: 0 };
  var side = 0, board = null, doneTimer = 0;   // board: 裏返しアニメ {t, switched}

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function layout(fresh) {
    cell = clamp(Math.min(W, Hc) * T.cellSize, 44, 92);
    var nc = Math.min(T.maxCols, Math.max(3, Math.floor((W - 56) / cell)));
    var nr = Math.min(T.maxRows, Math.max(3, Math.floor((Hc - 80) / cell)));
    r = cell * 0.4;
    var same = nc === cols && nr === rows && bumps.length === nc * nr;
    cols = nc; rows = nr;
    var gw = (cols - 1) * cell, gh = (rows - 1) * cell, x0 = (W - gw) / 2, y0 = (Hc - gh) / 2;
    panel = { x: x0 - cell * 0.8, y: y0 - cell * 0.8, w: gw + cell * 1.6, h: gh + cell * 1.6 };
    if (!same || fresh) {
      bumps = [];
      for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++)
        bumps.push({ x: x0 + i * cell, y: y0 + j * cell, col: i, row: j, flipped: false, h: 1, hv: 0, press: 0,
                     thresh: rnd(0.5, T.flipDepth), pressing: false, lock: false, strength: 0.5, local: [0, 0] });
    } else {
      for (var n = 0; n < bumps.length; n++) { bumps[n].x = x0 + bumps[n].col * cell; bumps[n].y = y0 + bumps[n].row * cell; }
    }
  }
  function resize(w, h, bottom) { W = w; H = h; Hc = h - bottom; layout(false); }
  function activate() {}
  function deactivate() { ptrs = {}; }

  function flip(b, i) {
    b.flipped = !b.flipped; b.lock = true; b.press = 0;
    b.hv += (b.flipped ? -1 : 1) * 14 * (0.6 + i);   // 勢いよく反対側へ
    var mul = Math.pow(2, (b.col - (cols - 1) / 2) * T.pitchSpread);
    var o = {}; for (var k in SND) o[k] = SND[k];
    o.pitchHigh *= mul; o.pitchLow *= mul;
    AudioEngine.play(b.flipped ? 'poko' : 'unpoko', i, o);
    Haptics.pulse(T.vibePoko);
    var all = bumps.every(function (x) { return x.flipped; });
    clearTimeout(doneTimer);
    if (all) doneTimer = setTimeout(startBoardFlip, T.allDoneDelaySec * 1000);
  }
  function startBoardFlip() {
    if (board || !bumps.every(function (x) { return x.flipped; })) return;
    board = { t: 0, switched: false };
    AudioEngine.play('whoosh', 0.5, SND);
    Haptics.pulse(15);
  }

  function pointerDown(id, x, y, info) { ptrs[id] = { x: x, y: y, strength: clamp(info.strength, 0.05, 1), bub: null, moved: false }; }
  function pointerMove(id, x, y) { var p = ptrs[id]; if (p) { p.x = x; p.y = y; p.moved = true; } }
  function pointerUp(id) { delete ptrs[id]; }

  function update(dt) {
    dt = Math.min(dt, 1 / 30);
    var i, id, b;
    if (board) {
      board.t += dt / T.flipSec;
      if (board.t >= 0.5 && !board.switched) {
        board.switched = true; side = 1 - side;
        for (i = 0; i < bumps.length; i++) { b = bumps[i]; b.flipped = false; b.h = 1; b.hv = 0; b.press = 0; b.lock = false; b.thresh = rnd(0.5, T.flipDepth); }
      }
      if (board.t >= 1) board = null;
    }
    for (i = 0; i < bumps.length; i++) bumps[i].pressing = false;
    if (!board) for (id in ptrs) {
      var p = ptrs[id], best = null, bd = r * 1.15;
      for (i = 0; i < bumps.length; i++) {
        b = bumps[i]; var d = Math.hypot(b.x - p.x, b.y - p.y);
        if (d < bd) { bd = d; best = b; }
      }
      if (best !== p.bub) {
        if (best && !best.lock && p.moved) best.press = Math.max(best.press, 0.6);   // なぞると勢いよく押したことに
        p.bub = best;
      }
      if (best) {
        best.pressing = true; best.strength = p.strength;
        best.local[0] = (p.x - best.x) / r; best.local[1] = (p.y - best.y) / r;
      }
    }
    var h = dt / 2;
    for (i = 0; i < bumps.length; i++) {
      b = bumps[i];
      if (b.pressing && !b.lock) {
        b.press += dt / T.popSec * (0.45 + b.strength);
        if (b.press >= b.thresh) flip(b, clamp(0.25 + b.strength * 0.6, 0, 1));
      } else {
        if (!b.pressing) b.lock = false;
        b.press = Math.max(0, b.press - dt / 0.06);
      }
      var tgt = b.flipped ? -1 : 1;
      if (b.press > 0 && !b.lock) {          // 押している間は、平らに近づく
        b.h = tgt * Math.max(0.05, 1 - b.press * 1.1); b.hv = 0;
      } else {                               // 離す・裏返ったあとは、バネでぷるんと落ちつく
        for (var s = 0; s < 2; s++) {
          b.hv += (T.springK * (tgt - b.h) - T.springDamp * b.hv) * h;
          b.h += b.hv * h;
        }
      }
    }
  }

  function drawBump(c, b, tray) {
    var hh = clamp(b.h, -1.5, 1.5), vis = clamp(hh, -1, 1);
    var sc = 1 + clamp(b.hv, -20, 20) * 0.004 - 0.05 * (1 - Math.abs(vis));
    var rr = r * sc;
    var hue = 12 + (b.row / Math.max(1, rows - 1)) * 300;
    // くぼみ側のへり
    c.fillStyle = 'rgba(0,0,0,0.28)';
    c.beginPath(); c.arc(b.x + r * 0.05, b.y + r * 0.12, r * 1.08, 0, Math.PI * 2); c.fill();
    var cv = Math.max(0, vis), cn = Math.max(0, -vis);
    // ふくらんでいる面
    var g = c.createRadialGradient(b.x - rr * 0.3, b.y - rr * 0.35, rr * 0.05, b.x, b.y, rr * 1.05);
    g.addColorStop(0, 'hsl(' + hue + ',80%,' + (86 - 6 * cn) + '%)');
    g.addColorStop(0.6, 'hsl(' + hue + ',68%,' + (72 - 8 * cn) + '%)');
    g.addColorStop(1, 'hsl(' + hue + ',58%,' + (58 + 4 * cn) + '%)');
    c.fillStyle = g; c.beginPath(); c.arc(b.x, b.y, rr, 0, Math.PI * 2); c.fill();
    c.save(); c.beginPath(); c.arc(b.x, b.y, rr, 0, Math.PI * 2); c.clip();
    if (cn > 0) {   // へこんだ面: 左上が影、右下が明るい
      var dg = c.createRadialGradient(b.x - rr * 0.35, b.y - rr * 0.4, rr * 0.1, b.x, b.y, rr * 1.1);
      dg.addColorStop(0, 'rgba(30,20,60,' + (0.5 * cn) + ')'); dg.addColorStop(0.8, 'rgba(30,20,60,' + (0.12 * cn) + ')'); dg.addColorStop(1, 'rgba(30,20,60,0)');
      c.fillStyle = dg; c.fillRect(b.x - rr, b.y - rr, rr * 2, rr * 2);
      c.strokeStyle = 'rgba(255,255,255,' + (0.5 * cn) + ')'; c.lineWidth = rr * 0.16; c.lineCap = 'round';
      c.beginPath(); c.arc(b.x, b.y, rr * 0.88, 0.1 * Math.PI, 0.65 * Math.PI); c.stroke();
    }
    if (cv > 0) {   // ふくらんだ面: つや
      c.save(); c.translate(b.x - rr * 0.3, b.y - rr * 0.36); c.rotate(-0.7); c.scale(1, 0.5);
      var hg = c.createRadialGradient(0, 0, 0, 0, 0, rr * 0.4);
      hg.addColorStop(0, 'rgba(255,255,255,' + (0.85 * cv) + ')'); hg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = hg; c.beginPath(); c.arc(0, 0, rr * 0.4, 0, Math.PI * 2); c.fill(); c.restore();
      c.strokeStyle = 'rgba(40,20,80,' + (0.22 * cv) + ')'; c.lineWidth = rr * 0.22;
      c.beginPath(); c.arc(b.x, b.y, rr, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
  }

  function draw(c) {
    var cx = panel.x + panel.w / 2, cy = panel.y + panel.h / 2, sx = 1, lift = 0;
    if (board) { var a = board.t * Math.PI; sx = Math.max(0.02, Math.abs(Math.cos(a))); lift = Math.sin(a); }
    c.save();
    c.translate(cx, cy); c.scale(sx * (1 + 0.04 * lift), 1 + 0.04 * lift); c.translate(-cx, -cy);
    var rad = cell * 0.55;
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 24 + 16 * lift; c.shadowOffsetY = 10 + 10 * lift;
    c.fillStyle = T.sideColors[side];
    c.beginPath();
    c.moveTo(panel.x + rad, panel.y);
    c.arcTo(panel.x + panel.w, panel.y, panel.x + panel.w, panel.y + panel.h, rad);
    c.arcTo(panel.x + panel.w, panel.y + panel.h, panel.x, panel.y + panel.h, rad);
    c.arcTo(panel.x, panel.y + panel.h, panel.x, panel.y, rad);
    c.arcTo(panel.x, panel.y, panel.x + panel.w, panel.y, rad);
    c.closePath(); c.fill(); c.restore();
    var tg = c.createLinearGradient(panel.x, panel.y, panel.x, panel.y + panel.h);
    tg.addColorStop(0, 'rgba(255,255,255,0.18)'); tg.addColorStop(1, 'rgba(0,0,0,0.15)');
    c.fillStyle = tg; c.fill();
    for (var i = 0; i < bumps.length; i++) drawBump(c, bumps[i]);
    c.restore();
  }

  return { resize: resize, update: update, draw: draw, pointerDown: pointerDown, pointerMove: pointerMove,
           pointerUp: pointerUp, activate: activate, deactivate: deactivate, _debug: function () { return { bumps: bumps }; } };
})();
