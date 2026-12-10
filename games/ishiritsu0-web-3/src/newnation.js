// ===== 好きな地域から始める（自分で国を作る） =====
var RK = window.RK = window.RK || {};
RK.CUSTOM_ID = 'custom';
RK.startMode = 'pick';        // 開始画面：'pick' = 今の国から選ぶ / 'custom' = 好きな地域から始める
RK.customRegion = null;       // 選んだ地域
RK.customName = '';
RK.customColor = '#e67e22';
RK.PALETTE = ['#e67e22', '#16a085', '#2980b9', '#8e44ad', '#c0392b', '#d4ac0d', '#27ae60', '#e84393',
              '#34495e', '#7f8c8d', '#00b5ad', '#a0522d'];

function nEsc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }

// 自分で作った国を、国の一覧（RK.DATA.nations）に入れる（前に作った国は消す）
RK.registerCustom = function (c) {
  RK.DATA.nations = RK.DATA.nations.filter(function (n) { return !n.custom; });
  if (c) RK.DATA.nations.push({ id: RK.CUSTOM_ID, name: c.name, color: c.color, custom: true, aiStyle: 'defend', home: c.home, start: c.start });
};

// 地域のまわり（n 歩先まで）の地域
function nearRegions(rid, steps) {
  var seen = {}, frontier = [rid]; seen[rid] = 0;
  for (var k = 1; k <= steps; k++) {
    var next = [];
    frontier.forEach(function (id) {
      RK.DATA.regions.forEach(function (o) {
        if (seen[o.id] == null && RK.areNeighbors(id, o.id)) { seen[o.id] = k; next.push(o.id); }
      });
    });
    frontier = next;
  }
  return seen;
}

// その地域から始めるときの、最初の数値（地域の人口・豊かさと、まわりの国の技術から決める）
RK.customStart = function (rid) {
  var C = RK.DATA.config, rd = RK.regionDef(rid), pop = rd.start.pop;
  var near = nearRegions(rid, 2), owners = {};
  Object.keys(near).forEach(function (id) { var o = RK.regionDef(id).start.owner; if (o) owners[o] = true; });
  var ns = Object.keys(owners).map(function (id) { return RK.nationDef(id); }).filter(function (n) { return n && !n.custom; });
  var count = {};
  ns.forEach(function (n) { (n.start.techs || []).forEach(function (t) { count[t] = (count[t] || 0) + 1; }); });
  var techs = Object.keys(count).filter(function (t) { return count[t] * 2 >= ns.length && ns.length > 0; });
  return {
    econ: Math.round((pop * C.incomePerPop + C.incomePerRegion) * 10) / 10,
    tech: techs.length,
    army: Math.round((C.garrisonBase + pop / 150) * 10) / 10,
    stability: 6,
    culture: Math.round((1 + rd.fertility * 0.5) * 10) / 10,
    techs: techs
  };
};

// その地域にもともといた国が、ほかに地域を持っていなければ、となりの空いた地域へ引っ越す
function nearestFree(s, rid) {
  var near = nearRegions(rid, 3), best = null;
  Object.keys(near).forEach(function (id) {
    if (id === rid || s.regions[id].owner) return;
    if (!best || near[id] < near[best] || (near[id] === near[best] && s.regions[id].pop > s.regions[best].pop)) best = id;
  });
  return best;
}

RK.newCustomGame = function (rid, name, color, speed) {
  var c = { name: name, color: color, home: rid, start: RK.customStart(rid) };
  RK.registerCustom(c);
  var s = RK.newGame(RK.CUSTOM_ID, speed);
  s.custom = c;
  var old = s.regions[rid].owner, place = RK.regionDef(rid).name;
  s.regions[rid].owner = RK.CUSTOM_ID;
  s.capitals[RK.CUSTOM_ID] = rid;
  if (old) {
    var oldName = RK.nationDef(old).name;
    if (!RK.alive(s, old)) {
      var f = nearestFree(s, rid);
      if (f) {
        s.regions[f].owner = old; s.capitals[old] = f;
        RK.addLog(s, oldName + 'は' + place + 'を離れ、' + RK.regionDef(f).name + 'へ本拠地を移した。');
      } else {
        RK.addLog(s, oldName + 'は' + place + 'を失い、いったん姿を消した。');
      }
    } else if (s.capitals[old] === rid) {
      var nc = RK.relocateCapital(s, old);
      RK.addLog(s, oldName + 'は本拠地を' + (nc ? RK.regionDef(nc).name : '別の地域') + 'へ移した。');
    }
  }
  s.ap = RK.apFor(s, RK.CUSTOM_ID).total;
  s.turnStart = RK.snapshot(s);
  return s;
};

// ---- 開始画面の「好きな地域から始める」 ----
RK.renderCustomStart = function () {
  var M = RK.DATA.worldMap, W = M.size[0], H = M.size[1];
  if (!RK.vb) RK.vb = [0, 0, W, H];
  var k = RK.zoomK(), fills = '', outs = '', labels = '', top = '';
  RK.DATA.regions.forEach(function (rd) {
    var g = M.regions[rd.id]; if (!g) return;
    var o = rd.start.owner ? RK.nationDef(rd.start.owner) : null, col = o ? o.color : RK.neutralColor(rd.id);
    fills += '<path class="reg' + (o ? '' : ' neutral') + '" data-id="' + rd.id + '" fill="' + col + '" stroke="' + col + '" d="' + g.d + '"/>';
    outs += '<path class="rout" d="' + g.o + '"/>';
    labels += '<text class="lbl" x="' + g.label[0] + '" y="' + g.label[1] + '">' + nEsc(rd.name.replace(/（.*）/, '')) + '</text>';
    if (RK.customRegion === rd.id) top += '<path class="rout sel" d="' + g.o + '"/>';
  });
  var map = '<div class="mapwrap"><div class="mapctl"><button id="btn-zin">＋</button><button id="btn-zout">－</button><button id="btn-zall">全体</button></div>' +
    '<svg id="map-svg" class="map" viewBox="' + RK.vb.join(' ') + '"><rect x="' + (-W) + '" y="' + (-H) + '" width="' + (W * 3) + '" height="' + (H * 3) + '" class="ocean"/>' +
    fills + '<path class="cline" d="' + M.countryLines + '"/>' + outs + top +
    '<g id="g-lbl" style="font-size:' + (11 * k) + 'px;stroke-width:' + (3 * k) + 'px">' + labels + '</g><g id="g-names"></g></svg></div>' +
    '<div class="small muted">ホイールで拡大・縮小／ドラッグで移動。始めたい地域をクリックしてください。</div>';
  var form = '';
  if (!RK.customRegion) {
    form = '<p>左の地図で、本拠地にしたい地域をクリックしてください。</p>';
  } else {
    var rd = RK.regionDef(RK.customRegion), st = RK.customStart(RK.customRegion), o = rd.start.owner ? RK.nationDef(rd.start.owner) : null;
    var only = o && RK.DATA.regions.filter(function (r) { return r.start.owner === o.id; }).length === 1;
    form = '<h3>★ ' + nEsc(rd.name) + '</h3><div class="small">人口 ' + rd.start.pop + '万　豊かさ ' + rd.fertility + '<br>' +
      (o ? 'いまは <b>' + nEsc(o.name) + '</b> の地域です。' + nEsc(o.name) + 'はAIの国として残り、' + (only ? 'となりの空いた地域へ引っ越します。' : '残りの地域で続きます。') : '無主の地域です。') + '</div>' +
      '<div class="small">最初の数値：経済 ' + st.econ + '　軍事力 ' + st.army + '　安定度 ' + st.stability + '　文化 ' + st.culture +
      '<br>技術：' + (st.techs.length ? st.techs.map(function (t) { return nEsc(RK.techDef(t).name); }).join('・') + '（まわりの国から）' : 'まだなし') + '</div>' +
      '<label class="small">国の名前<br><input id="cn-name" type="text" maxlength="16" value="' + nEsc(RK.customName) + '" placeholder="例：やまと連合"></label>' +
      '<div class="small">国の色</div><div class="palette">' + RK.PALETTE.map(function (c) {
        return '<button class="swatch' + (c === RK.customColor ? ' on' : '') + '" data-color="' + c + '" style="background:' + c + '"></button>';
      }).join('') + '<input id="cn-color" type="color" value="' + RK.customColor + '" title="自由な色"></div>' +
      '<button id="btn-cstart" class="next"' + (RK.customName.trim() ? '' : ' disabled') + '>この地域から始める</button>' +
      (RK.customName.trim() ? '' : '<div class="small muted">国の名前を入れてください。</div>');
  }
  return '<div class="cstart"><div class="cmap">' + map + '</div><div class="cform">' + form + '</div></div>';
};

// 開始画面の操作をつなぐ
RK.bindCustomStart = function () {
  Array.prototype.forEach.call(document.querySelectorAll('path.reg'), function (p) {
    p.onclick = function () { if (RK.mapDragged) return; RK.customRegion = p.getAttribute('data-id'); RK.renderStart(); };
  });
  var nm = document.getElementById('cn-name');
  if (nm) nm.oninput = function () {
    RK.customName = nm.value;
    var b = document.getElementById('btn-cstart'); if (b) b.disabled = !nm.value.trim();
  };
  Array.prototype.forEach.call(document.querySelectorAll('.swatch'), function (b) {
    b.onclick = function () { RK.customColor = b.getAttribute('data-color'); RK.renderStart(); };
  });
  var cc = document.getElementById('cn-color');
  if (cc) cc.onchange = function () { RK.customColor = cc.value; RK.renderStart(); };
  var go = document.getElementById('btn-cstart');
  if (go) go.onclick = function () {
    if (!RK.customName.trim()) return;
    RK.state = RK.newCustomGame(RK.customRegion, RK.customName.trim(), RK.customColor, RK.pickSpeed || 'normal');
    RK.sel = null; RK.viewIdx = null; RK.vb = null; RK.render();
  };
  RK.initMapControls();
};
