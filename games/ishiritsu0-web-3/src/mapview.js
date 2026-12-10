// ===== 地図を自由に見る（ホイールで拡大・縮小、ドラッグで移動、ダブルクリックで寄る、＋－ボタン） =====
// 地図の見えている範囲は RK.vb = [左, 上, 幅, 高さ]（地図の座標）。画面全体を描き直しても、この範囲は保たれる。
var RK = window.RK = window.RK || {};
RK.vb = null;            // いま見えている範囲（null なら最初は自国のまわり）
RK.mapPx = 1000;         // 地図が画面に何ピクセルの幅で出ているか（文字の大きさを保つのに使う）
RK.mapDragged = false;   // いまのマウス操作がドラッグだったか（ドラッグのあとはクリックにしない）
RK.ZOOM_MIN = 15;        // いちばん拡大したとき：世界全体の 1/15 の幅まで
RK.NATION_FONT = 13;     // 地図の国名の文字の大きさ（画面上のピクセル）。地域名は11

// 文字や矢じりを、拡大しても同じ大きさに見せるための倍率
RK.zoomK = function () { return (RK.vb ? RK.vb[2] : 1000) / (RK.mapPx || 1000); };

// 見える範囲を、地図の外へ行きすぎないように直す（縦横比は地図全体と同じにする）
RK.clampVB = function (vb) {
  var M = RK.DATA.worldMap, W = M.size[0], H = M.size[1];
  var w = Math.max(W / RK.ZOOM_MIN, Math.min(W, vb[2])), h = w * H / W;
  var x = vb[0], y = vb[1];
  if (w >= W) return [0, 0, W, H];
  var mx = W * 0.03, my = H * 0.03;              // 端は少しだけ余白を見せてよい
  x = Math.max(-mx, Math.min(W + mx - w, x));
  y = Math.max(-my, Math.min(H + my - h, y));
  return [x, y, w, h];
};

// 画面上の点（マウスの位置）を、地図の座標に直す
RK.clientToMap = function (svg, cx, cy) {
  var live = document.getElementById('map-svg');
  if (live) svg = live;                                   // 描き直したあとの、いま画面にある地図を使う
  var r = svg.getBoundingClientRect();
  if (!r.width || !r.height) return [RK.vb[0] + RK.vb[2] / 2, RK.vb[1] + RK.vb[3] / 2];
  return [RK.vb[0] + (cx - r.left) / r.width * RK.vb[2], RK.vb[1] + (cy - r.top) / r.height * RK.vb[3]];
};

// 地図の点 p を中心に、f 倍の範囲にする（f < 1 で拡大、f > 1 で縮小）
RK.zoomAt = function (p, f) {
  var vb = RK.vb, w = vb[2] * f;
  var nw = RK.clampVB([0, 0, w, 0])[2], r = nw / vb[2];
  RK.vb = RK.clampVB([p[0] - (p[0] - vb[0]) * r, p[1] - (p[1] - vb[1]) * r, nw, 0]);
  RK.viewIdx = null;
  RK.applyZoom();
  RK.scheduleArrows();
};

// 地域に寄って拡大する（ダブルクリック）
RK.zoomToRegion = function (rid) {
  RK.vb = RK.clampVB(RK.viewBox({ regions: [rid] }));
  RK.viewIdx = null;
  RK.applyZoom();
  RK.scheduleArrows();
};

// 見える範囲を地図に反映し、文字の大きさを直す（画面全体は描き直さない）
RK.applyZoom = function () {
  var svg = document.getElementById('map-svg');
  if (!svg || !svg.setAttribute) return;
  svg.setAttribute('viewBox', RK.vb.join(' '));      // 拡大・移動は、表示の位置と倍率を変えるだけ（描き直さない）
  Array.prototype.forEach.call(document.querySelectorAll('.zbtn'), function (b) {
    b.classList.toggle('on', RK.viewIdx != null && parseInt(b.getAttribute('data-v'), 10) === RK.viewIdx);
  });
  RK.scheduleText();
};
// 地名・国名の文字の大きさを、画面の上で同じに見えるように直す。
// 拡大・移動している間は直さず（文字もいっしょに大きく・小さくなる）、止まってから1回だけ直す
RK.applyText = function () {
  var svg = document.getElementById('map-svg');
  if (!svg) return;
  var w = svg.clientWidth || (svg.getBoundingClientRect ? svg.getBoundingClientRect().width : 0);
  if (w) RK.mapPx = w;
  var k = RK.zoomK();
  var gl = document.getElementById('g-lbl'), gn = document.getElementById('g-names');
  if (gl) { gl.style.fontSize = (11 * k) + 'px'; gl.style.strokeWidth = (3 * k) + 'px'; }
  if (gn) { gn.style.fontSize = (RK.NATION_FONT * k) + 'px'; gn.style.strokeWidth = (3 * k) + 'px'; }
};
RK.scheduleText = function () {
  clearTimeout(RK._textTimer);
  RK._textTimer = setTimeout(RK.applyText, 140);
};

// 矢じりの大きさは拡大に合わせて描き直す（動かしている間は待って、止まってから1回だけ）
RK.scheduleArrows = function () {
  clearTimeout(RK._arrowTimer);
  RK._arrowTimer = setTimeout(function () {
    var g = document.getElementById('g-arrows');
    if (g && RK.state) g.innerHTML = RK.renderArrows(RK.state, RK.zoomK(), true);
  }, 150);
};

// 描画のあとに、地図のマウス操作をつなぐ
RK.initMapControls = function () {
  var svg = document.getElementById('map-svg');
  if (!svg || !svg.addEventListener) return;
  if (svg._bound) return;                           // 地図は作り直さないので、つなぐのは最初の1回だけ
  svg._bound = true;
  var before = RK.mapPx;
  RK.applyZoom(); RK.applyText();
  if (Math.abs(RK.mapPx - before) > 2) RK.scheduleArrows();     // 地図の幅が変わったら矢じりも直す

  // ホイール：カーソルの位置を中心に拡大・縮小
  svg.addEventListener('wheel', function (e) {
    e.preventDefault();
    RK.zoomAt(RK.clientToMap(svg, e.clientX, e.clientY), Math.exp(e.deltaY * 0.0015));
  }, { passive: false });

  // ドラッグ：5ピクセル以上動いたらドラッグ（そのあとのクリックは無視する）
  svg.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    RK._drag = { x: e.clientX, y: e.clientY, vb: RK.vb.slice(), moved: false };
    // Shift＋ドラッグ、または「範囲選択」中は、地図を動かさずに範囲で自分の地域を選ぶ（ゲーム中だけ）
    if ((e.shiftKey || RK.boxMode) && RK.state && RK.state.regions && RK.boxStart) {
      var b = RK.boxStart(e); if (b) { RK._drag.box = true; }
    }
  });
  if (!RK._mapWinBound) {
    RK._mapWinBound = true;
    window.addEventListener('pointermove', function (e) {
      var d = RK._drag, sv = document.getElementById('map-svg');
      if (!d || !sv) return;
      var dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) < 5) return;
      d.moved = true;
      if (d.box) { RK.boxMove(d, e); return; }
      sv.classList.add('dragging');
      var r = sv.getBoundingClientRect();
      if (!r.width) return;
      var sc = d.vb[2] / r.width;
      RK.vb = RK.clampVB([d.vb[0] - dx * sc, d.vb[1] - dy * sc, d.vb[2], d.vb[3]]);
      RK.viewIdx = null;
      RK.applyZoom();
    });
    window.addEventListener('pointerup', function (e) {
      var d = RK._drag, sv = document.getElementById('map-svg');
      RK._drag = null;
      if (d && d.box && d.moved) { RK.mapDragged = true; setTimeout(function () { RK.mapDragged = false; }, 60); RK.boxEnd(d, e); return; }
      if (sv) sv.classList.remove('dragging');
      if (d && d.moved) {
        RK.mapDragged = true;                       // この直後のクリックは「地域を選んだ」にしない
        setTimeout(function () { RK.mapDragged = false; }, 60);
      }
    });
  }

  // ＋ － 全体表示 ボタン
  var c = function () { return [RK.vb[0] + RK.vb[2] / 2, RK.vb[1] + RK.vb[3] / 2]; };
  var zi = document.getElementById('btn-zin'), zo = document.getElementById('btn-zout'), za = document.getElementById('btn-zall');
  if (zi) zi.onclick = function () { RK.zoomAt(c(), 1 / 1.6); };
  if (zo) zo.onclick = function () { RK.zoomAt(c(), 1.6); };
  if (za) za.onclick = function () { RK.vb = RK.clampVB([0, 0, 1e9, 0]); RK.viewIdx = 0; RK.applyZoom(); RK.scheduleArrows(); };
};

// 同じ地域を素早く2回クリックしたら「ダブルクリック」（画面を描き直してもわかるように、自分で数える）
RK.isDoubleClick = function (rid) {
  var now = Date.now(), last = RK._lastClick;
  RK._lastClick = { rid: rid, t: now };
  return !!last && last.rid === rid && now - last.t < 400;
};
