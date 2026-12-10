// ===== 年代記・歴史改変度・この世界の歴史書 =====
// 年代記：ゲーム中の大きな出来事を、年号つきで s.chron に記録する（国の誕生・滅亡、大きな戦争、本拠地の陥落、独立、
//         国名の変化、偉人、世界で最初の発明、天災・疫病、気候、史実の出来事）
// 歴史改変度：国名・領土・人口の分布を、data/histmap.js の史実とくらべて、どれだけ離れたかを％で出す
var RK = window.RK = window.RK || {};

RK.CHRON_KIND = {
  start:    { icon: '🚩', name: 'はじまり' },
  birth:    { icon: '🏳', name: '国の誕生' },
  fall:     { icon: '💀', name: '国の滅亡' },
  war:      { icon: '⚔', name: '大きな戦争' },
  conquest: { icon: '🏰', name: '本拠地の陥落' },
  indep:    { icon: '✊', name: '独立' },
  averted:  { icon: '🛡', name: '危機を乗り越えた' },
  dynasty:  { icon: '👑', name: '国名の変化' },
  person:   { icon: '', name: '偉人' },        // 文の先頭に、偉人の種類の印（⚔📜💡🏛）がつく
  tech:     { icon: '💡', name: '発明' },
  disaster: { icon: '', name: '天災・疫病' },   // 文の先頭に、天災の印（☠🌋🌾）がつく
  climate:  { icon: '❄', name: '気候' },
  event:    { icon: '📜', name: '史実の出来事' }
};
function cEsc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }

// 年代記に1つ書く。nations：かかわった国（自分の国がいれば印がつく）
RK.chron = function (s, kind, text, year, nations) {
  if (!s || s.noChron) return;
  s.chron = s.chron || [];
  var n = (nations || []).filter(function (x) { return x; });
  s.chron.push({ y: year != null ? year : s.year, k: kind, t: text, m: n.indexOf(s.playerId) >= 0 ? 1 : 0 });
};

// ---- 史実の世界 ----
function atYear(list, year) {
  var v = list && list.length ? list[0][1] : null;
  (list || []).forEach(function (x) { if (x[0] <= year) v = x[1]; });
  return v;
}
RK.histOwner = function (rid, year) { return atYear((RK.DATA.histOwners || {})[rid], year); };
// 史実の人口の割合（地域のまとまりごと、合計100にそろえる）
RK.histShares = function (year) {
  var S = RK.DATA.histPop.shares, ys = Object.keys(S).map(Number).sort(function (a, b) { return a - b; });
  var lo = ys[0], hi = ys[ys.length - 1];
  ys.forEach(function (y) { if (y <= year) lo = y; });
  for (var i = ys.length - 1; i >= 0; i--) if (ys[i] >= year) hi = ys[i];
  var a = S[String(lo)], b = S[String(hi)], t = hi === lo ? 0 : (year - lo) / (hi - lo), out = {}, sum = 0;
  Object.keys(RK.DATA.histPop.areas).forEach(function (k) { out[k] = (a[k] || 0) * (1 - t) + (b[k] || 0) * t; sum += out[k]; });
  Object.keys(out).forEach(function (k) { out[k] = out[k] / sum * 100; });
  return out;
};

// ---- 歴史改変度 ----
// names：史実でその年にあった勢力のうち、この世界で滅んでいるか、国名がちがう割合
// land ：地域を治めている勢力が史実とちがう割合
// pop  ：世界の地域のまとまりごとの人口の割合のずれ（全部ずれていると100%）
RK.changeScore = function (s) {
  var y = s.year, hist = {}, land = 0, nReg = 0;
  RK.DATA.regions.forEach(function (rd) {
    var h = RK.histOwner(rd.id, y), o = s.regions[rd.id].owner;
    if (h) hist[h] = true;
    nReg++;
    if ((h || null) !== (o || null)) land++;
  });
  var fs = Object.keys(hist), wrong = 0;
  fs.forEach(function (f) {
    var hn = RK.dynNameAt ? RK.dynNameAt(f, y) : null;
    if (!RK.nationDef(f) || !RK.alive(s, f)) { wrong++; return; }
    if (hn && RK.nName(s, f) !== hn) wrong++;
  });
  var hs = RK.histShares(y), A = RK.DATA.histPop.areas, world = 0, g = {};
  Object.keys(A).forEach(function (k) { g[k] = 0; A[k].regions.forEach(function (rid) { g[k] += s.regions[rid] ? s.regions[rid].pop : 0; }); world += g[k]; });
  var diff = 0;
  Object.keys(A).forEach(function (k) { diff += Math.abs((world ? g[k] / world * 100 : 0) - hs[k]); });
  var names = fs.length ? wrong / fs.length : 0, landR = nReg ? land / nReg : 0, pop = Math.min(1, diff / 200);
  return { total: Math.round((names * 0.3 + landR * 0.4 + pop * 0.3) * 1000) / 10,
           names: Math.round(names * 1000) / 10, land: Math.round(landR * 1000) / 10, pop: Math.round(pop * 1000) / 10 };
};
// 毎ターン（endTurn から）：改変度を記録し、時代が変わったら、その時代のまとめを残す
RK.trackHistory = function (s, eraBefore) {
  var c = RK.changeScore(s);
  s.change = c;
  (s.changeHist = s.changeHist || []).push([s.year, c.total]);
  var eraNow = RK.eraOf(s.year).name;
  if (eraBefore !== eraNow || s.year >= RK.DATA.config.endYear) RK.eraSnapshot(s, eraBefore);
};
// 時代の終わりの様子（歴史書に使う）
RK.eraSnapshot = function (s, era) {
  s.eraSnaps = s.eraSnaps || {};
  var world = RK.DATA.regions.reduce(function (a, r) { return a + s.regions[r.id].pop; }, 0);
  var top = RK.DATA.nations.filter(function (n) { return RK.alive(s, n.id); }).map(function (n) {
    return { id: n.id, name: RK.nName(s, n.id), regions: RK.ownedRegions(s, n.id).length, share: Math.round(RK.nationPop(s, n.id) / world * 1000) / 10 };
  }).sort(function (a, b) { return b.share - a.share; }).slice(0, 3);
  s.eraSnaps[era] = { year: s.year, top: top, change: (s.change || RK.changeScore(s)).total,
                      me: RK.alive(s, s.playerId) ? { name: RK.nName(s, s.playerId), regions: RK.ownedRegions(s, s.playerId).length } : null };
};

// ---- 史実の年表（くらべる用） ----
RK.histTimeline = function () {
  if (RK._histTL) return RK._histTL;
  var rows = [];
  RK.DATA.events.forEach(function (e) { rows.push({ y: e.histYear, icon: '📜', t: e.name + '：' + e.histText }); });
  Object.keys(RK.DATA.dynasties).forEach(function (id) {
    RK.DATA.dynasties[id].steps.forEach(function (st) {
      if (st.major) rows.push({ y: st.year, icon: st.kind === 'appear' ? '🏳' : '👑', t: (st.name || RK.DYN_KIND[st.kind]) + '（' + RK.groupName(id) + '）：' + (st.hist || '') });
    });
  });
  ((RK.DATA.disasters || {}).historical || []).forEach(function (d) { rows.push({ y: d.year, icon: d.icon, t: d.name + '：' + (d.hist || '') }); });
  (RK.DATA.greatPeople || []).forEach(function (d) { rows.push({ y: d.year, icon: '🌟', t: d.name + '：' + (d.hist || '') }); });
  RK.DATA.techs.forEach(function (t) { if (t.histYear >= RK.DATA.config.startYear) rows.push({ y: t.histYear, icon: '💡', t: '「' + t.name + '」：' + (t.histNote || '') }); });
  rows.sort(function (a, b) { return a.y - b.y; });
  return (RK._histTL = rows);
};

// ---- 画面：歴史改変度（数字・内わけ・移り変わりの線） ----
RK.changeHtml = function (s) {
  var c = s.change || RK.changeScore(s), H = s.changeHist || [];
  var bar = function (label, v, help) {
    return '<div class="cbar"><span>' + label + '</span><span class="cb"><span style="width:' + Math.min(100, v) + '%"></span></span><b>' + v + '%</b><small class="muted">' + help + '</small></div>';
  };
  var svg = '';
  if (H.length > 1) {
    var x0 = RK.DATA.config.startYear, x1 = RK.DATA.config.endYear, W = 320, Hh = 60;
    var pts = H.map(function (p) { return (Math.round((p[0] - x0) / (x1 - x0) * W * 10) / 10) + ',' + (Math.round((Hh - p[1] / 100 * Hh) * 10) / 10); }).join(' ');
    svg = '<svg class="cline-chart" viewBox="0 0 ' + W + ' ' + Hh + '" preserveAspectRatio="none"><polyline points="' + pts + '"/></svg>' +
      '<div class="small muted cl-axis"><span>' + RK.fmtYear(x0) + '</span><span>' + RK.fmtYear(x1) + '</span></div>';
  }
  return '<div class="change"><div class="cbig">歴史改変度 <b>' + c.total + '%</b><small>（0%＝史実どおり。' + RK.fmtYear(s.year) + 'の史実とくらべて）</small></div>' +
    bar('国名', c.names, '史実でこの年にあった国が、滅んでいるか、ちがう国名') +
    bar('領土', c.land, '地域を治めている勢力が史実とちがう') +
    bar('人口の分布', c.pop, '世界の地域ごとの人口の割合のずれ') + svg + '</div>';
};

// ---- 画面：年代記（この世界と史実をならべる） ----
RK.chronTab = 'all';
RK.renderChronicle = function (s) {
  var eras = RK.DATA.timeline.eras, tab = RK.chronTab, cur = null;
  eras.forEach(function (e, i) { if (e.name === tab) cur = { from: e.from, to: eras[i + 1] ? eras[i + 1].from : 99999 }; });
  var inEra = function (y) { return !cur || (y >= cur.from && y < cur.to); };
  var h = '<div class="overlay"><div class="modal wide chron"><button class="rclose" id="btn-chron-close">閉じる ✕</button><h2>📖 年代記</h2>' + RK.changeHtml(s) +
    '<div class="chtabs"><button class="mini chtab' + (tab === 'all' ? ' on' : '') + '" data-t="all">すべて</button>';
  eras.forEach(function (e) { if (e.from <= s.year) h += '<button class="mini chtab' + (tab === e.name ? ' on' : '') + '" data-t="' + e.name + '">' + cEsc(e.name) + '</button>'; });
  h += '<label class="small chk"><input type="checkbox" id="chk-chron-mine"' + (RK.chronMine ? ' checked' : '') + '> 自分の国にかかわることだけ</label></div><div class="chcols"><div class="chcol"><h3>この世界</h3>';
  var mine = (s.chron || []).filter(function (e) { return inEra(e.y) && (!RK.chronMine || e.m); }).slice().sort(function (a, b) { return a.y - b.y; });
  if (!mine.length) h += '<div class="small muted">まだ記録がありません。</div>';
  mine.forEach(function (e) {
    var K = RK.CHRON_KIND[e.k] || { icon: '・', name: '' };
    h += '<div class="chrow' + (e.m ? ' me' : '') + '"><b>' + RK.fmtYear(e.y) + '</b> ' + K.icon + ' ' + cEsc(e.t) + '</div>';
  });
  h += '</div><div class="chcol hist"><h3>史実</h3>';
  RK.histTimeline().filter(function (e) { return inEra(e.y) && e.y <= Math.max(s.year, RK.DATA.config.startYear); }).forEach(function (e) {
    h += '<div class="chrow"><b>' + RK.fmtYear(e.y) + '</b> ' + e.icon + ' ' + cEsc(e.t) + '</div>';
  });
  return h + '</div></div></div></div>';
};

// ---- 画面：この世界の歴史書（ゲームの終わり） ----
RK.renderBook = function (s) {
  var eras = RK.DATA.timeline.eras, snaps = s.eraSnaps || {}, p = s.playerId, ch = s.change || RK.changeScore(s);
  var h = '<div class="overlay report-wrap"><div class="report book"><button class="rclose" id="btn-book-close">閉じる ✕</button>' +
    '<div class="small">' + RK.fmtYear(RK.DATA.config.startYear) + '〜' + RK.fmtYear(s.year) + '</div><h1>この世界の歴史書</h1>' +
    '<p class="lead">' + cEsc(((s.chron || [])[0] || {}).t || '') + '。' +
    (RK.alive(s, p) ? 'そして' + RK.fmtYear(s.year) + '、わが国は「' + cEsc(RK.nName(s, p)) + '」として ' + RK.ownedRegions(s, p).length + ' の地域を治めている。' : 'しかし、わが国は2026年を見ることなく滅んだ。') +
    'この世界は、史実から <b>' + ch.total + '%</b> 離れた歴史をたどった。</p>' + RK.changeHtml(s);
  eras.forEach(function (e, i) {
    var to = eras[i + 1] ? eras[i + 1].from : RK.DATA.config.endYear + 1;
    if (e.from > s.year) return;
    var list = (s.chron || []).filter(function (x) { return x.y >= e.from && x.y < to; });
    // 大事な出来事から：自分の国 → 滅亡・誕生・独立 → 偉人・戦争 → そのほか
    var rank = { fall: 1, birth: 1, indep: 1, averted: 2, conquest: 2, war: 2, person: 2, dynasty: 3, disaster: 3, tech: 3, climate: 2, event: 3, start: 0 };
    var pick = list.slice().sort(function (a, b) { return (b.m - a.m) || ((rank[a.k] || 4) - (rank[b.k] || 4)) || (a.y - b.y); }).slice(0, 12)
      .sort(function (a, b) { return a.y - b.y; });
    var sn = snaps[e.name];
    h += '<h2>第' + (i + 1) + '章　' + cEsc(e.name) + 'の時代（' + RK.fmtYear(e.from) + '〜）</h2>';
    if (sn) h += '<p>この時代の終わり（' + RK.fmtYear(sn.year) + '）に、世界でいちばん人口の多い国は ' +
      sn.top.map(function (t) { return '<b>' + cEsc(t.name) + '</b>（' + t.share + '%）'; }).join('、') + ' だった。' +
      (sn.me ? 'わが国「' + cEsc(sn.me.name) + '」は ' + sn.me.regions + ' 地域を治めていた。' : '') + '歴史改変度は ' + sn.change + '%。</p>';
    if (!pick.length) h += '<p class="muted">大きな出来事の記録はない。</p>';
    else h += '<ul class="booklist">' + pick.map(function (x) {
      var K = RK.CHRON_KIND[x.k] || { icon: '・' };
      return '<li' + (x.m ? ' class="me"' : '') + '><b>' + RK.fmtYear(x.y) + '</b> ' + K.icon + ' ' + cEsc(x.t) + '</li>';
    }).join('') + '</ul>' + (list.length > pick.length ? '<p class="small muted">（ほかに ' + (list.length - pick.length) + ' 件の出来事は、年代記で読める）</p>' : '');
  });
  return h + '<p><button class="next" id="btn-book-report">2026年の世界レポートを見る</button> <button id="btn-book-chron">年代記をぜんぶ読む</button></p></div></div>';
};
