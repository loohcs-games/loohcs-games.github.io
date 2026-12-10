// ===== デバッグ画面（F2 キーで表示/非表示） =====
// 数値を直接書き換えて、バランス調整に使う。
// 「設定」の欄は data/config.js と data/timeline.js の値。ここで変えた値は、ページを読み込み直すと元に戻る
// （ずっと使いたい値は、ファイルのほうを書きかえる）。
var RK = window.RK = window.RK || {};
RK.debugTab = 'nations';

RK.debugRefresh = function () {
  var box = document.getElementById('debug');
  if (!box || box.style.display === 'none' || !RK.state) return;
  var s = RK.state, p = s.playerId;
  var tabs = { nations: '国', diplo: '評判・関係', dyn: '国名・出現', auto: '自動テスト', config: '設定', time: '時代と年数' };
  var h = '<b>デバッグ（F2で閉じる）</b><div class="dbgtabs">';
  Object.keys(tabs).forEach(function (k) { h += '<button class="mini dbgtab' + (RK.debugTab === k ? ' on' : '') + '" data-tab="' + k + '">' + tabs[k] + '</button>'; });
  h += '</div>';
  if (RK.debugTab === 'nations') {
    h += '行動ポイント <input data-k="ap" type="number" value="' + s.ap + '"><br>';
    h += '年 <input data-k="year" type="number" value="' + s.year + '"><br>';
    RK.DATA.nations.forEach(function (n) {
      if (!RK.alive(s, n.id)) return;
      h += '<hr><b>' + n.name + '</b><br>';
      ['econ', 'gold', 'army', 'stability', 'culture', 'rep'].forEach(function (k) {
        h += k + ' <input data-n="' + n.id + '" data-k="' + k + '" type="number" step="0.5" value="' +
          Math.round((s.nations[n.id][k] || 0) * 10) / 10 + '"><br>';
      });
    });
    h += '<hr>イベントを起こす（条件を無視）<br><select id="dbg-ev">' +
      RK.DATA.events.map(function (e) { return '<option value="' + e.id + '">' + e.name + '</option>'; }).join('') +
      '</select> <button id="dbg-fire">起こす</button>';
    h += '<hr><button id="dbg-skip">10ターン一気に進める</button>';
  } else if (RK.debugTab === 'diplo') {
    h += '<div class="small">あなた（' + RK.nationDef(p).name + '）と各国の「関係の良さ」と、各国の「評判」</div>';
    RK.DATA.nations.forEach(function (n) {
      if (n.id === p || !RK.alive(s, n.id)) return;
      var r = RK.rel(s, p, n.id);
      h += '<hr><b>' + n.name + '</b>（' + ({ peace: '平和', war: '戦争', ally: '同盟' }[r.status]) + '）<br>' +
        '関係 <input data-op="' + n.id + '" type="number" step="5" value="' + Math.round(r.opinion || 0) + '"> ' +
        '評判 <input data-n="' + n.id + '" data-k="rep" type="number" step="5" value="' + Math.round(s.nations[n.id].rep || 0) + '">';
    });
  } else if (RK.debugTab === 'dyn') {
    // 勢力ごとの、いまの国名と次の段階（data/dynasties.js）。「起こす」で条件を無視して起こせる
    h += '<div class="small">勢力ごとの いまの国名 → 次の段階（data/dynasties.js）</div>';
    Object.keys(RK.DATA.dynasties).forEach(function (id) {
      if (!RK.nationDef(id) || !s.nations[id]) return;
      var rec = (s.dyn || {})[id] || { done: {} };
      var next = RK.DATA.dynasties[id].steps.filter(function (st) { return rec.done[st.id] == null; })[0];
      h += '<hr><b>' + RK.nName(s, id) + '</b> <span class="small">' + RK.groupName(id) + (RK.alive(s, id) ? '' : '（いない）') + '</span><br>';
      h += next ? '<span class="small">次：' + RK.fmtYear(next.year) + ' ' + (next.name || '') + '（' + RK.DYN_KIND[next.kind] + '）</span> <button class="mini dbgdyn" data-id="' + id + '" data-step="' + next.id + '">起こす</button>'
                : '<span class="small muted">これ以上の段階はない</span>';
    });
  } else if (RK.debugTab === 'auto') {
    // AIだけで2026年まで進めて、国ごとの人口の割合を史実の2026年と比べる（いまのゲームはそのまま）
    h += '<div class="small">すべての国をAIが動かして、紀元前500年から2026年まで自動で進めます。いま遊んでいるゲームはそのままです。' +
      '終わったら、国ごとの世界の人口の割合を、史実の2026年と並べて出します（1回で数秒）。</div>' +
      '回数 <input id="dbg-auto-n" type="number" min="1" max="10" value="3"> ' +
      '<button id="dbg-auto"' + (RK.autoTest.running ? ' disabled' : '') + '>AIだけで2026年まで自動で進める</button>' +
      '<div class="small" id="dbg-auto-prog">' + RK.autoTest.progress + '</div>' +
      (RK.autoTest.result && !RK.autoTest.running ? '<button id="dbg-auto-show">結果を見る</button>' : '') +
      '<hr><div class="small">兵力の差ごとに、表示される勝率と、本当に地域を取れた割合をくらべます（1000回ずつ。すぐ終わる）。</div>' +
      '<button id="dbg-btest">戦闘の勝率テスト</button>' +
      '<hr><div class="small">1つの国の安定度を4〜9に固定して2026年まで進め、独立・内乱などが何回起きたかを数えます（' + RK.STAB_NATIONS.length * RK.STAB_LEVELS.length + '試合。30秒ほど）。</div>' +
      '<button id="dbg-stab"' + (RK.autoTest.running ? ' disabled' : '') + '>安定度ごとの独立テスト</button>';
  } else if (RK.debugTab === 'config') {
    var C = RK.DATA.config;
    Object.keys(C).forEach(function (k) {
      if (typeof C[k] !== 'number') return;
      h += '<div class="dbgrow"><span>' + k + '</span><input data-cfg="' + k + '" type="number" step="any" value="' + C[k] + '"></div>';
    });
  } else {
    var T = RK.DATA.timeline;
    h += '<div class="small">期間ごとの1ターンの年数（「ふつう」のとき）</div>';
    T.segments.forEach(function (g, i) {
      h += '<div class="dbgrow"><span>' + RK.fmtYear(g.from) + '〜' + RK.fmtYear(g.to) + '</span><input data-seg="' + i + '" type="number" step="1" value="' + g.years + '"></div>';
    });
    h += '<div class="small">速さの倍率</div>';
    Object.keys(T.speeds).forEach(function (k) {
      h += '<div class="dbgrow"><span>' + T.speeds[k].name + (s.settings.speed === k ? '（いま）' : '') + '</span><input data-spd="' + k + '" type="number" step="0.1" value="' + T.speeds[k].mult + '"></div>';
    });
    h += '<div class="small">いまの1ターン：' + RK.turnYears(s) + '年</div>';
  }
  box.innerHTML = h;
  Array.prototype.forEach.call(box.querySelectorAll('.dbgtab'), function (b) {
    b.onclick = function () { RK.debugTab = b.getAttribute('data-tab'); RK.debugRefresh(); };
  });
  Array.prototype.forEach.call(box.querySelectorAll('input'), function (inp) {
    if (inp.id) return;                            // 回数の欄など、自分で処理するもの
    inp.onchange = function () {
      var v = parseFloat(inp.value); if (isNaN(v)) return;
      var nid = inp.getAttribute('data-n'), k = inp.getAttribute('data-k');
      if (inp.getAttribute('data-cfg')) RK.DATA.config[inp.getAttribute('data-cfg')] = v;
      else if (inp.getAttribute('data-seg') != null) RK.DATA.timeline.segments[parseInt(inp.getAttribute('data-seg'), 10)].years = Math.max(1, v);
      else if (inp.getAttribute('data-spd')) RK.DATA.timeline.speeds[inp.getAttribute('data-spd')].mult = Math.max(0.1, v);
      else if (inp.getAttribute('data-op')) RK.rel(s, p, inp.getAttribute('data-op')).opinion = Math.max(-100, Math.min(100, v));
      else if (nid) s.nations[nid][k] = v;
      else s[k] = v;
      RK.render();
    };
  });
  var fire = document.getElementById('dbg-fire');
  if (fire) fire.onclick = function () {
    RK.fireEvent(s, RK.eventDef(document.getElementById('dbg-ev').value));
    RK.render();
  };
  Array.prototype.forEach.call(box.querySelectorAll('.dbgdyn'), function (b) {
    b.onclick = function () {
      var id = b.getAttribute('data-id'), sid = b.getAttribute('data-step');
      var step = RK.DATA.dynasties[id].steps.filter(function (x) { return x.id === sid; })[0];
      if (!RK.alive(s, id) && !(step.reviveIn || []).length) { alert('この勢力はいまいないので、この段階は起こせません'); return; }
      if (!RK.alive(s, id)) {                      // 現れる場所が強い国に治められていても、むりやり出す
        var rid = step.reviveIn[0];
        RK.spawnNation(s, id, rid, { name: step.name || RK.dynNameAt(id, s.year) });
        s.dyn[id].done[step.id] = s.year;
        RK.addLog(s, '【デバッグ】' + RK.nName(s, id) + 'が' + RK.regionDef(rid).name + 'に現れた。');
      } else RK.fireDynasty(s, id, step, s.year);
      RK.render();
    };
  });
  var au = document.getElementById('dbg-auto');
  if (au) au.onclick = function () {
    RK.startAutoTest(parseInt(document.getElementById('dbg-auto-n').value, 10) || 3);
    RK.debugRefresh();
  };
  var sb = document.getElementById('dbg-stab');
  if (sb) sb.onclick = function () { RK.startStabilityTest(1); RK.debugRefresh(); };
  var bt = document.getElementById('dbg-btest');
  if (bt) bt.onclick = function () { RK.battleTest(1000); };
  var as = document.getElementById('dbg-auto-show');
  if (as) as.onclick = function () { RK.autoTest.show = true; RK.render(); };
  var skip = document.getElementById('dbg-skip');
  if (skip) skip.onclick = function () {
    for (var i = 0; i < 10 && !s.over; i++) { s.pending = []; RK.endTurn(s); }
    s.pending = [];
    RK.render();
  };
};

document.addEventListener('keydown', function (e) {
  if (e.key !== 'F2') return;
  e.preventDefault();
  var box = document.getElementById('debug');
  box.style.display = box.style.display === 'none' ? 'block' : 'none';
  RK.debugRefresh();
});
