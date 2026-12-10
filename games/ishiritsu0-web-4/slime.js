/* スライム。輪になった質点を、位置ベースの物理(PBD)で動かす。数字は config.js */
const SlimeToy = (function () {
  var T = TUNING.slime, N = T.points, SND = T.sound;
  var px = new Float32Array(N), py = new Float32Array(N);
  var vx = new Float32Array(N), vy = new Float32Array(N);
  var tx = new Float32Array(N), ty = new Float32Array(N), nx = new Float32Array(N), ny = new Float32Array(N);   // 計算用（使い回す）
  var ox = new Float32Array(N), oy = new Float32Array(N);   // 1つ前の位置
  var qx = new Float32Array(N), qy = new Float32Array(N);   // もとの丸い形
  var W = 0, H = 0, Hc = 0, hx = 0, hy = 0, R0 = 100, L0 = 10, A0 = 1;
  var built = false;
  var presses = {}, grabs = {}, dimples = [];
  var SUB = 8, ITER = 2;

  function fac(tau, h) { return 1 - Math.exp(-h / tau); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function centroid() {
    var x = 0, y = 0;
    for (var i = 0; i < N; i++) { x += px[i]; y += py[i]; }
    return [x / N, y / N];
  }
  function area() {
    var a = 0;
    for (var i = 0; i < N; i++) { var j = (i + 1) % N; a += px[i] * py[j] - px[j] * py[i]; }
    return a * 0.5;
  }

  function build() {
    R0 = Math.min(W, Hc) * T.size;
    for (var i = 0; i < N; i++) {
      var a = i / N * Math.PI * 2 - Math.PI / 2;
      qx[i] = Math.cos(a) * R0; qy[i] = Math.sin(a) * R0;
      px[i] = hx + qx[i]; py[i] = hy + qy[i]; vx[i] = vy[i] = 0;
    }
    L0 = 2 * Math.PI * R0 / N;
    A0 = area() * T.puff;
    built = true;
  }

  function resize(w, h, bottom) {
    W = w; H = h; Hc = h - bottom; hx = W / 2; hy = Hc / 2;
    if (!built) { build(); return; }
    var c = centroid(), nr = Math.min(W, Hc) * T.size, s = nr / R0;
    for (var i = 0; i < N; i++) {
      px[i] = hx + (px[i] - c[0]) * s; py[i] = hy + (py[i] - c[1]) * s;
      qx[i] *= s; qy[i] *= s;
    }
    R0 = nr; L0 *= s; A0 *= s * s;
  }

  /* ------------ 物理 ------------ */
  function constraints(h) {
    var i, j, k, dx, dy, d;
    var fE = fac(T.edgeRecoverSec, h), fSm = fac(T.smoothSec, h),
        fSh = fac(T.shapeRecoverSec, h), fA = fac(T.areaRecoverSec, h);
    var Lmax = L0 * T.stretchMax;
    // ふちの長さ
    for (i = 0; i < N; i++) {
      j = (i + 1) % N;
      dx = px[j] - px[i]; dy = py[j] - py[i]; d = Math.sqrt(dx * dx + dy * dy) || 1e-4;
      var target = L0, kk = fE;
      if (d > Lmax) { target = Lmax; kk = 1; }
      var c = (d - target) / d * 0.5 * kk;
      px[i] += dx * c; py[i] += dy * c; px[j] -= dx * c; py[j] -= dy * c;
    }
    // 表面張力（となりの点の真ん中に寄せる）
    for (i = 0; i < N; i++) {
      var a = (i + N - 1) % N, b = (i + 1) % N;
      tx[i] = (px[a] + px[b]) * 0.5 - px[i]; ty[i] = (py[a] + py[b]) * 0.5 - py[i];
    }
    for (i = 0; i < N; i++) { px[i] += tx[i] * fSm; py[i] += ty[i] * fSm; }
    // もとの形にもどる力（回転も許す）
    var c0 = centroid(), sn = 0, cs = 0;
    for (i = 0; i < N; i++) {
      var rx = px[i] - c0[0], ry = py[i] - c0[1];
      sn += qx[i] * ry - qy[i] * rx; cs += qx[i] * rx + qy[i] * ry;
    }
    var ang = Math.atan2(sn, cs), co = Math.cos(ang), si = Math.sin(ang);
    for (i = 0; i < N; i++) {
      var gx = c0[0] + co * qx[i] - si * qy[i], gy = c0[1] + si * qx[i] + co * qy[i];
      px[i] += (gx - px[i]) * fSh; py[i] += (gy - py[i]) * fSh;
    }
    // 面積を保つ（空気でふくらむ力）
    var A = area(), per = 0;
    for (i = 0; i < N; i++) { j = (i + 1) % N; per += Math.hypot(px[j] - px[i], py[j] - py[i]); }
    var delta = clamp((A0 - A) / (per || 1) * fA, -R0 * 0.04, R0 * 0.04);
    for (i = 0; i < N; i++) {
      var p = (i + N - 1) % N, q = (i + 1) % N;
      var ex = px[q] - px[p], ey = py[q] - py[p], l = Math.sqrt(ex * ex + ey * ey) || 1;
      nx[i] = ey / l; ny[i] = -ex / l;
    }
    for (i = 0; i < N; i++) { px[i] += nx[i] * delta; py[i] += ny[i] * delta; }
  }

  function substep(h) {
    var i, id;
    var dm = Math.exp(-T.damping * h);
    var fHome = fac(T.homeSec, h);
    var c = centroid();
    var hxm = (hx - c[0]) * fHome, hym = (hy - c[1]) * fHome;
    for (i = 0; i < N; i++) {
      ox[i] = px[i]; oy[i] = py[i];
      vx[i] *= dm; vy[i] *= dm;
      px[i] += vx[i] * h + hxm; py[i] += vy[i] * h + hym;
    }
    // 指で押す
    var Sr = R0 * T.pressRadius;
    for (id in presses) {
      var pr = presses[id];
      var push = T.pressSpeed * R0 * (0.2 + 0.8 * pr.level) * h;
      for (i = 0; i < N; i++) {
        var dx = px[i] - pr.x, dy = py[i] - pr.y, d = Math.sqrt(dx * dx + dy * dy) || 1e-3;
        if (d < Sr) { var f = 1 - d / Sr; px[i] += dx / d * f * push; py[i] += dy / d * f * push; }
      }
    }
    for (var it = 0; it < ITER; it++) constraints(h / ITER);
    // つまんだ部分は指についてくる
    var fG = fac(T.grabSec, h);
    for (id in grabs) {
      var g = grabs[id];
      for (var k = 0; k < g.idx.length; k++) {
        var n = g.idx[k], w = g.w[k] * fG;
        px[n] += (g.x + g.ox[k] * g.pinch - px[n]) * w;
        py[n] += (g.y + g.oy[k] * g.pinch - py[n]) * w;
      }
    }
    // 壁
    var m = R0 * 0.04;
    for (i = 0; i < N; i++) {
      px[i] = clamp(px[i], m, W - m); py[i] = clamp(py[i], m, Hc - m);
    }
    var vmax = T.maxSpeed * R0;
    for (i = 0; i < N; i++) {
      var ux = (px[i] - ox[i]) / h, uy = (py[i] - oy[i]) / h, sp = Math.sqrt(ux * ux + uy * uy);
      if (sp > vmax) { ux *= vmax / sp; uy *= vmax / sp; }
      vx[i] = ux; vy[i] = uy;
    }
  }

  function update(dt) {
    if (!built) return;
    dt = Math.min(dt, 1 / 30);
    var id;
    for (id in presses) {
      var p = presses[id];
      p.level += (1 - p.level) * fac(T.pressRampSec, dt);
      p.dimple.d = p.level;
    }
    for (id in grabs) {
      var g = grabs[id];
      g.pinch = Math.max(0.15, g.pinch - T.pinchPerSec * dt * g.pinch);
      var c = centroid();
      var stretch = clamp((Math.hypot(g.x - c[0], g.y - c[1]) / R0 - 1) / 2, 0, 1);
      g.speed += (g.rawSpeed - g.speed) * fac(0.06, dt); g.rawSpeed *= Math.exp(-dt / 0.08);
      g.stretch = stretch;
      AudioEngine.stretchUpdate(g.speed / (R0 * 4), stretch);
    }
    var h = dt / SUB;
    for (var s = 0; s < SUB; s++) substep(h);
    for (var i = dimples.length - 1; i >= 0; i--) {
      var dm = dimples[i];
      if (!dm.held) dm.d *= Math.exp(-dt / T.dimpleSec);
      if (dm.d < 0.02 && !dm.held) dimples.splice(i, 1);
    }
  }

  /* ------------ 入力 ------------ */
  function nearest(x, y) {
    var b = -1, bd = 1e12;
    for (var i = 0; i < N; i++) {
      var d = (px[i] - x) * (px[i] - x) + (py[i] - y) * (py[i] - y);
      if (d < bd) { bd = d; b = i; }
    }
    return [b, Math.sqrt(bd)];
  }
  function inside(x, y) {
    var c = false;
    for (var i = 0, j = N - 1; i < N; j = i++) {
      if (((py[i] > y) !== (py[j] > y)) && (x < (px[j] - px[i]) * (y - py[i]) / (py[j] - py[i]) + px[i])) c = !c;
    }
    return c;
  }
  function impulse(x, y, power) {
    var Sr = R0 * 1.7;
    for (var i = 0; i < N; i++) {
      var dx = px[i] - x, dy = py[i] - y, d = Math.sqrt(dx * dx + dy * dy) || 1e-3;
      if (d < Sr) { var f = 1 - d / Sr; vx[i] += dx / d * f * power * R0; vy[i] += dy / d * f * power * R0; }
    }
  }

  function pointerDown(id, x, y, info) {
    if (!built) return;
    var n = nearest(x, y), j = n[0], dist = n[1];
    var inn = inside(x, y);
    var strength = clamp(info.strength, 0, 1);
    if (dist < R0 * T.grabReach) {
      // つまむ
      var K = T.grabSpread, idx = [], w = [], ox_ = [], oy_ = [];
      for (var k = -K; k <= K; k++) {
        var q = (j + k + N) % N;
        idx.push(q); w.push(Math.exp(-(k * k) / (K * K * 0.5)));
        ox_.push(px[q] - x); oy_.push(py[q] - y);
      }
      grabs[id] = { idx: idx, w: w, ox: ox_, oy: oy_, x: x, y: y, pinch: 1, speed: 0, rawSpeed: 0, stretch: 0, t0: performance.now() };
      AudioEngine.play('grab', 0.3 + strength * 0.4, SND);
      AudioEngine.stretchStart(SND);
      Haptics.pulse(T.vibePress);
    } else if (inn) {
      var slap = strength > 0.62;
      var dm = { x: x, y: y, r: R0 * T.dimpleSize, d: 0.2, held: true };
      dimples.push(dm);
      presses[id] = { x: x, y: y, level: 0.15, t0: performance.now(), dimple: dm, lastSmear: 0, lx: x, ly: y };
      if (slap) {
        impulse(x, y, T.slapPower * strength);
        AudioEngine.play('slap', strength, SND);
        Haptics.pulse(T.vibeSlap);
      } else {
        impulse(x, y, 0.6 * strength);
        AudioEngine.play('press', 0.25 + strength * 0.6, SND);
        Haptics.pulse(T.vibePress);
      }
    }
  }

  function pointerMove(id, x, y) {
    var g = grabs[id];
    if (g) {
      g.rawSpeed = Math.max(g.rawSpeed, Math.hypot(x - g.x, y - g.y) * 60);
      g.x = x; g.y = y;
      return;
    }
    var p = presses[id];
    if (p) {
      var d = Math.hypot(x - p.lx, y - p.ly);
      p.x = x; p.y = y; p.dimple.x = x; p.dimple.y = y;
      if (d > R0 * 0.1) {
        // なぞると、跡が残る
        var old = p.dimple; old.held = false;
        var dm = { x: x, y: y, r: R0 * T.dimpleSize, d: p.level, held: true };
        dimples.push(dm); p.dimple = dm; p.lx = x; p.ly = y;
        var now = performance.now();
        if (now - p.lastSmear > 90) {
          p.lastSmear = now;
          AudioEngine.play('smear', clamp(d / (R0 * 0.5), 0.1, 0.7), SND);
          Haptics.pulse(3);
        }
      }
    }
  }

  function pointerUp(id) {
    var g = grabs[id];
    if (g) {
      AudioEngine.stretchEnd();
      if (g.stretch > 0.1) {
        AudioEngine.play('snap', clamp(g.stretch * 1.2, 0.2, 1), SND);
        Haptics.pulse(T.vibeSnap);
      }
      delete grabs[id];
      return;
    }
    var p = presses[id];
    if (p) {
      p.dimple.held = false;
      AudioEngine.play('release', 0.15 + p.level * 0.7, SND);
      Haptics.pulse(T.vibeRelease);
      delete presses[id];
    }
  }

  /* ------------ 描画 ------------ */
  function path(c) {
    c.beginPath();
    c.moveTo((px[N - 1] + px[0]) / 2, (py[N - 1] + py[0]) / 2);
    for (var i = 0; i < N; i++) {
      var j = (i + 1) % N;
      c.quadraticCurveTo(px[i], py[i], (px[i] + px[j]) / 2, (py[i] + py[j]) / 2);
    }
    c.closePath();
  }

  function draw(c) {
    if (!built) return;
    var cc = centroid(), cx = cc[0], cy = cc[1];
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (var i = 0; i < N; i++) {
      if (px[i] < minX) minX = px[i]; if (px[i] > maxX) maxX = px[i];
      if (py[i] < minY) minY = py[i]; if (py[i] > maxY) maxY = py[i];
    }
    var rx = (maxX - minX) / 2, ry = (maxY - minY) / 2, rr = Math.max(rx, ry);

    // かげ
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = R0 * 0.28; c.shadowOffsetY = R0 * 0.14;
    c.fillStyle = T.colorDeep; path(c); c.fill();
    c.restore();

    // 本体
    var g = c.createRadialGradient(cx - rx * 0.25, cy - ry * 0.35, rr * 0.05, cx, cy, rr * 1.15);
    g.addColorStop(0, T.colorLight); g.addColorStop(0.5, T.colorMid); g.addColorStop(1, T.colorDeep);
    c.fillStyle = g; path(c); c.fill();

    c.save();
    path(c); c.clip();
    // ふちの内がわの影（右下ほど濃い）
    var sh = c.createLinearGradient(minX, minY, maxX, maxY);
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(20,70,90,0.05)'); sh.addColorStop(1, 'rgba(20,70,90,0.55)');
    c.strokeStyle = sh; c.lineJoin = 'round';
    path(c);
    var w = [34, 22, 12, 5];
    for (var k = 0; k < w.length; k++) { c.lineWidth = w[k] * R0 / 130; c.globalAlpha = 0.28; c.stroke(); }
    c.globalAlpha = 1;
    // ふちの光（左上）
    var rim = c.createLinearGradient(minX, minY, maxX, maxY);
    rim.addColorStop(0, 'rgba(255,255,255,0.85)'); rim.addColorStop(0.45, 'rgba(255,255,255,0.12)'); rim.addColorStop(1, 'rgba(255,255,255,0)');
    c.strokeStyle = rim; c.lineWidth = R0 * 0.05; path(c); c.stroke();

    // 指のあと
    for (var d = 0; d < dimples.length; d++) {
      var m = dimples[d], r = m.r * (0.75 + 0.35 * m.d), a = Math.min(1, m.d);
      var dg = c.createRadialGradient(m.x - r * 0.15, m.y - r * 0.2, r * 0.05, m.x, m.y, r);
      dg.addColorStop(0, 'rgba(25,80,95,' + (0.26 * a) + ')');
      dg.addColorStop(0.7, 'rgba(25,80,95,' + (0.12 * a) + ')');
      dg.addColorStop(1, 'rgba(25,80,95,0)');
      c.fillStyle = dg; c.beginPath(); c.arc(m.x, m.y, r, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,' + (0.5 * a) + ')'; c.lineCap = 'round'; c.lineWidth = r * 0.14;
      c.beginPath(); c.arc(m.x, m.y, r * 0.86, -0.15 * Math.PI, 0.7 * Math.PI); c.stroke();
    }

    // つや（ハイライト）
    c.save();
    c.translate(cx - rx * 0.36, cy - ry * 0.42); c.rotate(-0.6);
    c.scale(1, 0.42);
    var hl = c.createRadialGradient(0, 0, 0, 0, 0, rr * 0.32);
    hl.addColorStop(0, 'rgba(255,255,255,0.8)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = hl; c.beginPath(); c.arc(0, 0, rr * 0.32, 0, Math.PI * 2); c.fill();
    c.restore();
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.beginPath(); c.arc(cx - rx * 0.1, cy - ry * 0.6, rr * 0.03, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  function deactivate() {
    AudioEngine.stretchEnd();
    presses = {}; grabs = {};
  }

  return { resize: resize, update: update, draw: draw, pointerDown: pointerDown, pointerMove: pointerMove,
           pointerUp: pointerUp, deactivate: deactivate,
           _debug: function () { return { px: px, py: py, R0: R0, area: area, centroid: centroid }; } };
})();
