/* 低反発スクイーズ。ゆっくり一定の速さで膨らみもどる。数字は config.js */
const MemoryToy = (function () {
  var T = TUNING.memory, N = T.points, SND = T.sound;
  var px = new Float32Array(N), py = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N);
  var tx = new Float32Array(N), ty = new Float32Array(N), nx = new Float32Array(N), ny = new Float32Array(N);   // 計算用（使い回す）
  var ox = new Float32Array(N), oy = new Float32Array(N), qx = new Float32Array(N), qy = new Float32Array(N);
  var W = 0, H = 0, Hc = 0, hx = 0, hy = 0, R0 = 100, L0 = 10, A0 = 1, built = false;
  var At = 0, presses = {}, dimples = [], pores = [], squash = 0, SUB = 8, ITER = 2, lastSq = 0;
  for (var pi = 0; pi < 26; pi++) {
    var pa = Math.random() * Math.PI * 2, pr = Math.sqrt(Math.random()) * 0.85;
    pores.push([Math.cos(pa) * pr, Math.sin(pa) * pr, 0.012 + Math.random() * 0.03]);
  }

  function fac(tau, h) { return 1 - Math.exp(-h / tau); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function centroid() { var x = 0, y = 0; for (var i = 0; i < N; i++) { x += px[i]; y += py[i]; } return [x / N, y / N]; }
  function area() { var a = 0; for (var i = 0; i < N; i++) { var j = (i + 1) % N; a += px[i] * py[j] - px[j] * py[i]; } return a * 0.5; }

  function build() {
    R0 = Math.min(W, Hc) * T.size;
    var e = 2 / T.squareness;
    for (var i = 0; i < N; i++) {
      var a = i / N * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
      qx[i] = (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), e) * R0;
      qy[i] = (s < 0 ? -1 : 1) * Math.pow(Math.abs(s), e) * R0;
      px[i] = hx + qx[i]; py[i] = hy + qy[i]; vx[i] = vy[i] = 0;
    }
    var per = 0;
    for (i = 0; i < N; i++) { var j = (i + 1) % N; per += Math.hypot(qx[j] - qx[i], qy[j] - qy[i]); }
    L0 = per / N; A0 = area() * T.puff; At = A0; built = true;
  }
  function resize(w, h, bottom) {
    W = w; H = h; Hc = h - bottom; hx = W / 2; hy = Hc / 2;
    if (!built) { build(); return; }
    var c = centroid(), nr = Math.min(W, Hc) * T.size, s = nr / R0;
    for (var i = 0; i < N; i++) { px[i] = hx + (px[i] - c[0]) * s; py[i] = hy + (py[i] - c[1]) * s; qx[i] *= s; qy[i] *= s; }
    R0 = nr; L0 *= s; A0 *= s * s; At *= s * s;
  }

  function fit(c0) {   // もとの形に最もよく重なる回転
    var sn = 0, cs = 0;
    for (var i = 0; i < N; i++) {
      var rx = px[i] - c0[0], ry = py[i] - c0[1];
      sn += qx[i] * ry - qy[i] * rx; cs += qx[i] * rx + qy[i] * ry;
    }
    return Math.atan2(sn, cs);
  }

  function constraints(h) {
    var i, j, dx, dy, d;
    var fE = fac(T.edgeRecoverSec, h), fSm = fac(T.smoothSec, h), fSh = fac(T.shapeRecoverSec, h), fA = fac(T.areaRecoverSec, h);
    var Lmax = L0 * T.stretchMax;
    for (i = 0; i < N; i++) {
      j = (i + 1) % N; dx = px[j] - px[i]; dy = py[j] - py[i]; d = Math.sqrt(dx * dx + dy * dy) || 1e-4;
      var target = L0, kk = fE; if (d > Lmax) { target = Lmax; kk = 1; }
      var c = (d - target) / d * 0.5 * kk;
      px[i] += dx * c; py[i] += dy * c; px[j] -= dx * c; py[j] -= dy * c;
    }
    for (i = 0; i < N; i++) {
      var a = (i + N - 1) % N, b = (i + 1) % N;
      tx[i] = (px[a] + px[b]) * 0.5 - px[i]; ty[i] = (py[a] + py[b]) * 0.5 - py[i];
    }
    for (i = 0; i < N; i++) { px[i] += tx[i] * fSm; py[i] += ty[i] * fSm; }
    // ゆっくり一定の速さで膨らみもどる（低反発）
    var c0 = centroid(), ang = fit(c0), co = Math.cos(ang), si = Math.sin(ang), maxStep = T.reboundSpeed * R0 * h;
    for (i = 0; i < N; i++) {
      var gx = c0[0] + co * qx[i] - si * qy[i], gy = c0[1] + si * qx[i] + co * qy[i];
      var ex = gx - px[i], ey = gy - py[i], len = Math.sqrt(ex * ex + ey * ey);
      if (len > 1e-5) { var mv = Math.min(len, maxStep + len * fSh) / len; px[i] += ex * mv; py[i] += ey * mv; }
    }
    var A = area(), per = 0;
    for (i = 0; i < N; i++) { j = (i + 1) % N; per += Math.hypot(px[j] - px[i], py[j] - py[i]); }
    var delta = clamp((At - A) / (per || 1) * fA, -R0 * 0.04, R0 * 0.04);
    for (i = 0; i < N; i++) {
      var p = (i + N - 1) % N, q = (i + 1) % N, ex2 = px[q] - px[p], ey2 = py[q] - py[p], l = Math.sqrt(ex2 * ex2 + ey2 * ey2) || 1;
      nx[i] = ey2 / l; ny[i] = -ex2 / l;
    }
    for (i = 0; i < N; i++) { px[i] += nx[i] * delta; py[i] += ny[i] * delta; }
  }

  function substep(h) {
    var i, id, dm = Math.exp(-T.damping * h), fHome = fac(T.homeSec, h), c = centroid();
    var hxm = (hx - c[0]) * fHome, hym = (hy - c[1]) * fHome;
    for (i = 0; i < N; i++) {
      ox[i] = px[i]; oy[i] = py[i]; vx[i] *= dm; vy[i] *= dm;
      px[i] += vx[i] * h + hxm; py[i] += vy[i] * h + hym;
    }
    var Sr = R0 * T.pressRadius;
    for (id in presses) {
      var pr = presses[id], push = T.pressSpeed * R0 * (0.15 + 0.85 * pr.level) * h;
      for (i = 0; i < N; i++) {
        var dx = px[i] - pr.x, dy = py[i] - pr.y, d = Math.sqrt(dx * dx + dy * dy) || 1e-3;
        if (d < Sr) {
          // ふちを握ると中へ、真ん中を押すと外へ（指の向こう側から押す点を使う）
          var sx = px[i] - (pr.x + (pr.x - c[0]) * T.gripReach), sy = py[i] - (pr.y + (pr.y - c[1]) * T.gripReach);
          var sd = Math.sqrt(sx * sx + sy * sy) || 1e-3, f = 1 - d / Sr;
          var ddx = sx / sd * f * push, ddy = sy / sd * f * push;
          px[i] += ddx; py[i] += ddy; ox[i] += ddx; oy[i] += ddy;   // 押した分は勢い(速度)にしない
        }
      }
    }
    // 面積は、押されて減った分から、ゆっくり一定の速さで元にもどる
    var Aa = area(); if (Aa < At) At = Aa;
    At = Math.min(At + 2 * Math.PI * R0 * R0 * T.reboundSpeed * h, A0 * (1 + T.bulge * squash));
    for (var it = 0; it < ITER; it++) constraints(h / ITER);
    var m = R0 * 0.04;
    for (i = 0; i < N; i++) { px[i] = clamp(px[i], m, W - m); py[i] = clamp(py[i], m, Hc - m); }
    var vmax = T.maxSpeed * R0;
    for (i = 0; i < N; i++) {
      var ux = (px[i] - ox[i]) / h, uy = (py[i] - oy[i]) / h, sp = Math.sqrt(ux * ux + uy * uy);
      if (sp > vmax) { ux *= vmax / sp; uy *= vmax / sp; }
      vx[i] = ux * T.velKeep; vy[i] = uy * T.velKeep;
    }
  }

  function update(dt) {
    if (!built) return;
    dt = Math.min(dt, 1 / 30);
    var id, h = dt / SUB, s, i, any = false;
    for (id in presses) { var p = presses[id]; any = true; p.level += (1 - p.level) * fac(T.pressRampSec, dt); p.dimple.d = p.level; }
    for (s = 0; s < SUB; s++) substep(h);
    // どれだけへこんでいるか（もとの形とのずれ）
    var c0 = centroid(), ang = fit(c0), co = Math.cos(ang), si = Math.sin(ang), sum = 0;
    for (i = 0; i < N; i++) {
      var gx = c0[0] + co * qx[i] - si * qy[i], gy = c0[1] + si * qx[i] + co * qy[i];
      sum += (gx - px[i]) * (gx - px[i]) + (gy - py[i]) * (gy - py[i]);
    }
    var dev = Math.sqrt(sum / N) / R0, sq = clamp(dev / T.squashFull, 0, 1);
    squash += (sq - squash) * fac(0.08, dt);
    // 膨らんでいる間だけ、空気の音
    var rising = !any && squash < lastSq + 0.0005 ? squash : 0;
    AudioEngine.airUpdate(any ? 0 : squash, T.airVolume);
    lastSq = squash;
    for (i = dimples.length - 1; i >= 0; i--) {
      var dmp = dimples[i];
      if (!dmp.held) dmp.d *= Math.exp(-dt / T.dimpleSec);
      if (dmp.d < 0.02 && !dmp.held) dimples.splice(i, 1);
    }
  }

  function pointerDown(id, x, y, info) {
    if (!built) return;
    var c = centroid();
    var near = Math.hypot(x - c[0], y - c[1]) < R0 * 1.3;
    if (!near) return;
    var dm = { x: x, y: y, r: R0 * T.dimpleSize, d: 0.2, held: true };
    dimples.push(dm);
    presses[id] = { x: x, y: y, level: 0.1, dimple: dm, lx: x, ly: y };
    AudioEngine.play('squeeze', 0.25 + clamp(info.strength, 0, 1) * 0.6, SND);
    Haptics.pulse(T.vibeSqueeze);
  }
  function pointerMove(id, x, y) {
    var p = presses[id]; if (!p) return;
    p.x = x; p.y = y; p.dimple.x = x; p.dimple.y = y;
    if (Math.hypot(x - p.lx, y - p.ly) > R0 * 0.12) {
      p.dimple.held = false;
      var dm = { x: x, y: y, r: R0 * T.dimpleSize, d: p.level, held: true };
      dimples.push(dm); p.dimple = dm; p.lx = x; p.ly = y;
    }
  }
  function pointerUp(id) {
    var p = presses[id]; if (!p) return;
    p.dimple.held = false; delete presses[id];
  }

  function path(c) {
    c.beginPath();
    c.moveTo((px[N - 1] + px[0]) / 2, (py[N - 1] + py[0]) / 2);
    for (var i = 0; i < N; i++) { var j = (i + 1) % N; c.quadraticCurveTo(px[i], py[i], (px[i] + px[j]) / 2, (py[i] + py[j]) / 2); }
    c.closePath();
  }

  function draw(c) {
    if (!built) return;
    var cc = centroid(), cx = cc[0], cy = cc[1], minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, i;
    for (i = 0; i < N; i++) {
      if (px[i] < minX) minX = px[i]; if (px[i] > maxX) maxX = px[i];
      if (py[i] < minY) minY = py[i]; if (py[i] > maxY) maxY = py[i];
    }
    var rx = (maxX - minX) / 2, ry = (maxY - minY) / 2, rr = Math.max(rx, ry);
    c.save();
    c.shadowColor = 'rgba(0,0,0,' + (0.5 - 0.25 * squash) + ')'; c.shadowBlur = R0 * (0.28 - 0.14 * squash); c.shadowOffsetY = R0 * (0.14 - 0.08 * squash);
    c.fillStyle = T.colorDeep; path(c); c.fill(); c.restore();
    var g = c.createRadialGradient(cx - rx * 0.25, cy - ry * 0.35, rr * 0.05, cx, cy, rr * 1.15);
    g.addColorStop(0, T.colorLight); g.addColorStop(0.5, T.colorMid); g.addColorStop(1, T.colorDeep);
    c.fillStyle = g; path(c); c.fill();
    c.save(); path(c); c.clip();
    // 小さな気泡（スポンジの穴）
    c.fillStyle = 'rgba(120,50,70,0.09)';
    for (i = 0; i < pores.length; i++) {
      var q = pores[i];
      c.beginPath(); c.ellipse(cx + q[0] * rx, cy + q[1] * ry, q[2] * rr * 1.2, q[2] * rr, 0, 0, Math.PI * 2); c.fill();
    }
    var sh = c.createLinearGradient(minX, minY, maxX, maxY);
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(120,50,70,0.05)'); sh.addColorStop(1, 'rgba(120,50,70,0.5)');
    c.strokeStyle = sh; c.lineJoin = 'round'; path(c);
    var w = [34, 22, 12, 5];
    for (i = 0; i < w.length; i++) { c.lineWidth = w[i] * R0 / 130; c.globalAlpha = 0.28; c.stroke(); }
    c.globalAlpha = 1;
    var rim = c.createLinearGradient(minX, minY, maxX, maxY);
    rim.addColorStop(0, 'rgba(255,255,255,0.8)'); rim.addColorStop(0.45, 'rgba(255,255,255,0.1)'); rim.addColorStop(1, 'rgba(255,255,255,0)');
    c.strokeStyle = rim; c.lineWidth = R0 * 0.05; path(c); c.stroke();
    for (i = 0; i < dimples.length; i++) {
      var m = dimples[i], r = m.r * (0.8 + 0.4 * m.d), a = Math.min(1, m.d);
      var dg = c.createRadialGradient(m.x - r * 0.15, m.y - r * 0.2, r * 0.05, m.x, m.y, r);
      dg.addColorStop(0, 'rgba(110,40,60,' + (0.32 * a) + ')'); dg.addColorStop(0.7, 'rgba(110,40,60,' + (0.15 * a) + ')'); dg.addColorStop(1, 'rgba(110,40,60,0)');
      c.fillStyle = dg; c.beginPath(); c.arc(m.x, m.y, r, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,' + (0.4 * a) + ')'; c.lineCap = 'round'; c.lineWidth = r * 0.12;
      c.beginPath(); c.arc(m.x, m.y, r * 0.86, -0.15 * Math.PI, 0.7 * Math.PI); c.stroke();
    }
    var ha = 0.75 * (1 - 0.55 * squash);
    c.save(); c.translate(cx - rx * 0.36, cy - ry * 0.42); c.rotate(-0.6); c.scale(1, 0.42);
    var hl = c.createRadialGradient(0, 0, 0, 0, 0, rr * 0.32);
    hl.addColorStop(0, 'rgba(255,255,255,' + ha + ')'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = hl; c.beginPath(); c.arc(0, 0, rr * 0.32, 0, Math.PI * 2); c.fill(); c.restore();
    c.restore();
  }

  function deactivate() { presses = {}; AudioEngine.airUpdate(0, T.airVolume); }

  return { resize: resize, update: update, draw: draw, pointerDown: pointerDown, pointerMove: pointerMove,
           pointerUp: pointerUp, deactivate: deactivate, _debug: function () { return { squash: function () { return squash; }, centroid: centroid, px: px, py: py, R0: R0 }; } };
})();
