/* プチプチ。1粒ずつが小さなバネの輪(ソフトボディ)。数字は config.js */
const BubbleToy = (function () {
  var T = TUNING.bubble, SND = T.sound, K = 14;
  var W = 0, H = 0, Hc = 0, cols = 0, rows = 0, cell = 60, r = 24;
  var bubs = [], ptrs = {}, sheetAnim = 1, allDone = false, panel = { x: 0, y: 0, w: 0, h: 0 };
  var againBtn = null;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function makeBubble(x, y, idx) {
    var b = { x: x, y: y, popped: false, press: 0, d: 0, dv: 0, local: [0, 0], strength: 0.4, hold: 0,
              thresh: rnd(T.popStrengthMin, 1), off: new Float32Array(K), vel: new Float32Array(K),
              lines: [], idx: idx, flash: 0, pressing: false };
    for (var i = 0; i < 6; i++) b.lines.push([rnd(0, Math.PI * 2), rnd(0.25, 0.45), rnd(0.55, 0.85)]);
    return b;
  }

  function layout(fresh) {
    cell = clamp(Math.min(W, Hc) * T.cellSize * 3.2, 42, 84);
    var nc = Math.min(T.maxCols, Math.max(3, Math.floor((W - 40) / cell)));
    var nr = Math.min(T.maxRows, Math.max(3, Math.floor((Hc - 60) / (cell * 0.88))));
    r = cell * 0.43;
    var same = (nc === cols && nr === rows && bubs.length === nc * nr);
    cols = nc; rows = nr;
    var gw = cols * cell + cell * 0.5, gh = (rows - 1) * cell * 0.88 + cell;
    var x0 = (W - gw) / 2 + cell / 2, y0 = (Hc - gh) / 2 + cell / 2;
    panel = { x: x0 - cell * 0.75, y: y0 - cell * 0.75, w: gw + cell * 0.5, h: gh + cell * 0.5 };
    if (!same || fresh) {
      var old = bubs; bubs = [];
      for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++)
        bubs.push(makeBubble(x0 + i * cell + (j % 2 ? cell / 2 : 0), y0 + j * cell * 0.88, j * cols + i));
    } else {
      for (var j2 = 0; j2 < rows; j2++) for (var i2 = 0; i2 < cols; i2++) {
        var b = bubs[j2 * cols + i2];
        b.x = x0 + i2 * cell + (j2 % 2 ? cell / 2 : 0); b.y = y0 + j2 * cell * 0.88;
      }
    }
  }

  function resize(w, h, bottom) { W = w; H = h; Hc = h - bottom; layout(false); }

  function newSheet(silent) {
    layout(true); sheetAnim = 0; allDone = false;
    setBtn(false);
    if (!silent) { AudioEngine.play('sheet', 0.6, SND); Haptics.pulse(10); }
  }
  function setBtn(show) {
    if (!againBtn) return;
    againBtn.classList.toggle('hide', !show);
  }
  function activate() {
    againBtn = document.getElementById('again');
    if (!againBtn._wired) { againBtn._wired = true; againBtn.addEventListener('click', function () { AudioEngine.unlock(); newSheet(false); }); }
    setBtn(allDone);
  }
  function deactivate() { ptrs = {}; setBtn(false); }

  function pop(b, i) {
    b.popped = true; b.flash = 1;
    for (var k = 0; k < K; k++) b.vel[k] += rnd(1, 2.4) * (0.6 + i);
    b.dv += 1.5 * (0.5 + i);
    AudioEngine.play('pop', i, SND);
    Haptics.pulse(T.vibePop);
    var left = 0;
    for (var n = 0; n < bubs.length; n++) if (!bubs[n].popped) left++;
    if (left === 0) { allDone = true; setTimeout(function () { if (allDone && againBtn) setBtn(true); }, 600); }
  }

  /* ------------ 入力 ------------ */
  function pointerDown(id, x, y, info) { ptrs[id] = { x: x, y: y, strength: clamp(info.strength, 0.05, 1) }; }
  function pointerMove(id, x, y) { var p = ptrs[id]; if (p) { p.x = x; p.y = y; p.moved = true; } }
  function pointerUp(id) { delete ptrs[id]; }

  /* ------------ 物理 ------------ */
  function update(dt) {
    dt = Math.min(dt, 1 / 30);
    if (sheetAnim < 1) sheetAnim = Math.min(1, sheetAnim + dt / 0.7);
    var i, id, b;
    for (i = 0; i < bubs.length; i++) { bubs[i].pressing = false; }
    // いま指が乗っている粒
    for (id in ptrs) {
      var p = ptrs[id], best = null, bd = r * 1.05;
      for (i = 0; i < bubs.length; i++) {
        b = bubs[i];
        var d = Math.hypot(b.x - p.x, b.y - p.y);
        if (d < bd) { bd = d; best = b; }
      }
      if (best !== p.bub) {
        // なぞって新しい粒に入ったら、勢いよく押したことにする
        if (best && !best.popped && p.moved) best.press = Math.max(best.press, 0.55);
        p.bub = best;
      }
      if (best && !best.popped) {
        best.pressing = true; best.strength = p.strength;
        best.local[0] = (p.x - best.x) / r; best.local[1] = (p.y - best.y) / r;
      }
    }
    var h = dt / 2, kS = T.springK, kD = T.springDamp, kN = T.springK * 0.5;
    for (i = 0; i < bubs.length; i++) {
      b = bubs[i];
      if (!b.popped) {
        if (b.pressing) {
          if (b.press === 0 && b.strength > 0.8) b.press = 0.5;      // 勢いよく叩いたとき
          b.hold += dt;
          b.press += dt / T.popSec * (0.45 + b.strength);
          if (b.press >= b.thresh) {
            pop(b, clamp(0.2 + b.strength * 0.55 + Math.min(b.hold, 0.5) * 0.4, 0, 1));
          }
        } else if (b.press > 0) {
          if (b.hold > 0 && b.press > 0.25) AudioEngine.play('soft', b.press, SND);   // 割れずにはなした
          b.hold = 0;
          b.press = Math.max(0, b.press - dt / 0.07);
        }
      }
      if (b.flash > 0) b.flash = Math.max(0, b.flash - dt / 0.35);
      var tgtD = b.popped ? 0.9 : b.press, tgtR = b.popped ? -T.poppedDent : 0;
      for (var s = 0; s < 2; s++) {
        b.dv += (kS * (tgtD - b.d) - kD * b.dv) * h; b.d += b.dv * h;
        for (var k = 0; k < K; k++) {
          var a = k / K * Math.PI * 2;
          var target = tgtR;
          if (!b.popped) {
            var wx = Math.cos(a) * 0.85 - b.local[0], wy = Math.sin(a) * 0.85 - b.local[1];
            var w = b.pressing ? Math.exp(-(wx * wx + wy * wy) / 0.6) : 0;
            target = -b.press * T.dentDepth * (0.3 + 0.7 * w);
          }
          var avg = (b.off[(k + K - 1) % K] + b.off[(k + 1) % K]) * 0.5;
          b.vel[k] += (kS * (target - b.off[k]) + kN * (avg - b.off[k]) - kD * b.vel[k]) * h;
        }
        for (k = 0; k < K; k++) b.off[k] += b.vel[k] * h;
      }
    }
  }

  /* ------------ 描画 ------------ */
  function ring(c, b, scale, base) {
    var pts = [], rr = r * scale;
    for (var k = 0; k < K; k++) {
      var a = k / K * Math.PI * 2, rad = rr * (base + b.off[k] * 0.9);
      pts.push([b.x + Math.cos(a) * rad, b.y + Math.sin(a) * rad]);
    }
    c.beginPath();
    c.moveTo((pts[K - 1][0] + pts[0][0]) / 2, (pts[K - 1][1] + pts[0][1]) / 2);
    for (var i = 0; i < K; i++) {
      var q = pts[(i + 1) % K];
      c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + q[0]) / 2, (pts[i][1] + q[1]) / 2);
    }
    c.closePath();
  }

  function drawBubble(c, b, sc) {
    var d = clamp(b.d, 0, 1.2);
    if (!b.popped) {
      // かげ
      c.fillStyle = 'rgba(0,0,0,' + (0.22 * (1 - d * 0.5)) + ')';
      c.beginPath(); c.ellipse(b.x + r * 0.1, b.y + r * 0.2, r * sc * 0.95, r * sc * 0.9, 0, 0, Math.PI * 2); c.fill();
      ring(c, b, sc, 0.98);
      var g = c.createRadialGradient(b.x - r * 0.3, b.y - r * 0.35, r * 0.05, b.x, b.y, r * 1.05);
      g.addColorStop(0, T.colorLight); g.addColorStop(0.55, 'rgba(190,215,250,0.85)'); g.addColorStop(1, T.colorEdge);
      c.fillStyle = g; c.fill();
      c.save(); ring(c, b, sc, 0.98); c.clip();
      // 押すと中がかげる
      if (d > 0.02) {
        var dg = c.createRadialGradient(b.x + b.local[0] * r * 0.3, b.y + b.local[1] * r * 0.3, 0, b.x, b.y, r);
        dg.addColorStop(0, 'rgba(60,90,150,' + (0.5 * Math.min(1, d)) + ')'); dg.addColorStop(1, 'rgba(60,90,150,0)');
        c.fillStyle = dg; c.fillRect(b.x - r, b.y - r, r * 2, r * 2);
      }
      // ふちの影
      c.strokeStyle = 'rgba(40,70,130,0.35)'; c.lineWidth = r * 0.22; ring(c, b, sc, 0.98); c.stroke();
      // つや
      var ha = 0.85 * (1 - Math.min(1, d) * 0.7);
      c.save(); c.translate(b.x - r * 0.32, b.y - r * 0.38); c.rotate(-0.7); c.scale(1, 0.5);
      var hg = c.createRadialGradient(0, 0, 0, 0, 0, r * 0.38);
      hg.addColorStop(0, 'rgba(255,255,255,' + ha + ')'); hg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = hg; c.beginPath(); c.arc(0, 0, r * 0.38, 0, Math.PI * 2); c.fill(); c.restore();
      c.fillStyle = 'rgba(255,255,255,' + (ha * 0.8) + ')';
      c.beginPath(); c.arc(b.x + r * 0.28, b.y + r * 0.34, r * 0.07, 0, Math.PI * 2); c.fill();
      c.restore();
    } else {
      // 割れた粒: へこんだまま
      ring(c, b, sc, 0.88);
      c.fillStyle = 'rgba(120,150,200,0.22)'; c.fill();
      c.save(); ring(c, b, sc, 0.88); c.clip();
      var pg = c.createRadialGradient(b.x - r * 0.25, b.y - r * 0.3, r * 0.05, b.x, b.y, r);
      pg.addColorStop(0, 'rgba(40,60,110,0.38)'); pg.addColorStop(0.8, 'rgba(40,60,110,0.1)'); pg.addColorStop(1, 'rgba(40,60,110,0)');
      c.fillStyle = pg; c.fillRect(b.x - r, b.y - r, r * 2, r * 2);
      c.strokeStyle = 'rgba(255,255,255,0.26)'; c.lineWidth = 1.2; c.lineCap = 'round';
      for (var i = 0; i < b.lines.length; i++) {
        var L = b.lines[i];
        c.beginPath();
        c.moveTo(b.x + Math.cos(L[0]) * r * L[1], b.y + Math.sin(L[0]) * r * L[1]);
        c.lineTo(b.x + Math.cos(L[0] + 0.15) * r * L[2], b.y + Math.sin(L[0] + 0.15) * r * L[2]);
        c.stroke();
      }
      c.restore();
      c.strokeStyle = 'rgba(210,228,255,0.45)'; c.lineWidth = 1.6;
      ring(c, b, sc, 0.88); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2;
      c.beginPath(); c.arc(b.x, b.y, r * 0.8, 0.1 * Math.PI, 0.65 * Math.PI); c.stroke();
      if (b.flash > 0) {
        c.strokeStyle = 'rgba(255,255,255,' + (0.5 * b.flash) + ')'; c.lineWidth = 2;
        c.beginPath(); c.arc(b.x, b.y, r * (1 + (1 - b.flash) * 0.8), 0, Math.PI * 2); c.stroke();
      }
    }
  }

  function draw(c) {
    // シート
    c.save();
    var pa = clamp(sheetAnim * 2, 0, 1);
    c.globalAlpha = pa;
    var rad = cell * 0.5;
    c.beginPath();
    c.moveTo(panel.x + rad, panel.y);
    c.arcTo(panel.x + panel.w, panel.y, panel.x + panel.w, panel.y + panel.h, rad);
    c.arcTo(panel.x + panel.w, panel.y + panel.h, panel.x, panel.y + panel.h, rad);
    c.arcTo(panel.x, panel.y + panel.h, panel.x, panel.y, rad);
    c.arcTo(panel.x, panel.y, panel.x + panel.w, panel.y, rad);
    c.closePath();
    c.fillStyle = 'rgba(170,200,240,0.08)'; c.fill();
    c.strokeStyle = 'rgba(200,220,255,0.18)'; c.lineWidth = 1.5; c.stroke();
    c.restore();
    for (var i = 0; i < bubs.length; i++) {
      var sc = clamp((sheetAnim * 1.8 - (bubs[i].idx / bubs.length) * 0.8), 0, 1);
      sc = sc < 1 ? 1 - Math.pow(1 - sc, 3) * (1 + 0.4 * Math.sin(sc * 6)) : 1;
      if (sc > 0.01) drawBubble(c, bubs[i], sc);
    }
  }

  return { resize: resize, update: update, draw: draw, pointerDown: pointerDown, pointerMove: pointerMove,
           pointerUp: pointerUp, activate: activate, deactivate: deactivate,
           _debug: function () { return { bubs: bubs, newSheet: newSheet }; } };
})();
