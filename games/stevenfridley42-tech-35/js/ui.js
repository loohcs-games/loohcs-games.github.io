'use strict';
const UI = { place: null, sel: null, panel: null, paused: false, ctx: null, holdPanel: false, thumbs: {} };
const $ = (s) => document.querySelector(s);
function fmt(n) { n = Math.round(n); if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2) + '百万'; if (Math.abs(n) >= 1e4) return (n / 1e4).toFixed(1) + '万'; return n.toLocaleString('ja-JP'); }
function bar(f, col = '#c99a32') { return `<div class="bar"><i style="width:${clamp(f * 100, 0, 100).toFixed(1)}%;background:${col}"></i></div>`; }

function makeThumbs() {
  for (const k in B) {
    const sp = SPR[k] ? SPR[k][0] : null, c = document.createElement('canvas'); c.width = 96; c.height = 72;
    const g = c.getContext('2d');
    if (sp) { const s = Math.min(92 / sp.c.width, 70 / sp.c.height); g.drawImage(sp.c, (96 - sp.c.width * s) / 2, (72 - sp.c.height * s) / 2, sp.c.width * s, sp.c.height * s); }
    else if (k === 'field') {
      g.save(); g.translate(48, 18); g.scale(1, 0.5); g.rotate(Math.PI / 4);
      g.fillStyle = g.createPattern(TEX.f_green, 'repeat'); g.fillRect(-28, -28, 56, 56); g.strokeStyle = '#7a6040'; g.lineWidth = 3; g.strokeRect(-28, -28, 56, 56); g.restore();
    }
    UI.thumbs[k] = c.toDataURL();
  }
}

// ===== 上の帯 =====
function buildTop() {
  let h = '';
  for (const k of RES_ORDER) h += `<div class="res" id="r_${k}" title="${RES[k].name}：${RES[k].desc}"><span class="ic">${RES[k].icon}</span><b>0</b></div>`;
  $('#resbar').innerHTML = h;
  $('#speed').innerHTML = [['⏸', 0], ['▶', 1], ['▶▶', 2], ['×4', 4], ['×8', 8], ['×16', 16]].map(([t, s]) => `<button data-sp="${s}">${t}</button>`).join('');
  $('#speed').onclick = (e) => { const s = e.target.dataset.sp; if (s === undefined) return; setSpeed(+s); };
}
function setSpeed(s) { if (s === 0) UI.paused = true; else { UI.paused = false; G.speed = s; } updateTop(); }
function updateTop() {
  $('#date').textContent = dateText();
  const se = SEASON[seasonOf()]; const chip = $('#season'); chip.textContent = `${se.name}・${se.jp}`; chip.style.background = se.color;
  const cons = G.pop + G.conscripts;
  for (const k of RES_ORDER) {
    const el = $('#r_' + k + ' b'); let v = G.res[k];
    if (k === 'stone') v = G.res.stone;
    el.textContent = fmt(v);
    const low = (k === 'bread' || k === 'beer') ? v < cons * 3 : k === 'tools' ? v < 10 : k === 'grain' ? v < cons * 0.3 : false;
    el.parentNode.classList.toggle('low', low);
  }
  $('#r_grain').title = `穀物：${fmt(G.res.grain)} / 倉の容量 ${fmt(storeCap())}袋。${RES.grain.desc}`;
  $('#pop').innerHTML = `👥 村人 <b>${G.pop}</b><small>/${housing()}</small>` + (G.conscripts ? ` 　⛺ 賦役 <b>${G.conscripts}</b>` : '');
  $('#mor').innerHTML = `☺ 士気 <b class="${G.morale < 35 ? 'bad' : ''}">${Math.round(G.morale)}</b> 　✚ 健康 <b class="${G.health < 45 ? 'bad' : ''}">${Math.round(G.health)}</b> 　<span title="王の信頼：高いと王の倉からの配給と賦役の人数がふえる。低すぎると長を解かれる">👑 信頼 <b class="${G.trust < 25 ? 'bad' : ''}">${Math.round(G.trust)}</b></span>`;
  document.querySelectorAll('#speed button').forEach(b => b.classList.toggle('on', UI.paused ? b.dataset.sp === '0' : +b.dataset.sp === G.speed));
  const p = G.pyr;
  $('#pyrmini').innerHTML = `△ ${phaseName()} ${p.phase === 'build' ? `第${p.layer + 1}段 ${Math.round(layerFrac() * 100)}%` : ''}`;
  if (G.flood.level > 0.02) $('#flood').textContent = `増水 ${Math.round(G.flood.level / Math.max(0.01, G.flood.q) * 100)}%（今年：${G.flood.name}）`; else $('#flood').textContent = `今年の増水：${G.flood.name}`;
}
function phaseName() { return { survey: '測量・整地', build: '石積み', cap: '頂上石', polish: '仕上げ', done: '完成' }[G.pyr.phase]; }

// ===== 建てるメニュー =====
function buildMenu() {
  const tabs = $('#tabs'); tabs.innerHTML = MENU.map((m, i) => `<button data-m="${m.key}" class="${i === 0 ? 'on' : ''}">${m.name}</button>`).join('') +
    `<span class="sep"></span><button data-p="pyramid" class="hot">△ ピラミッド現場</button><button data-p="jobs">⚒ 仕事の割り振り</button><button data-p="overview">📜 村のようす</button><button data-p="harbor">⛵ 港の注文</button><button data-p="vill">👥 村人たち</button>`;
  tabs.onclick = (e) => {
    const m = e.target.dataset.m, p = e.target.dataset.p;
    if (m) { tabs.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b === e.target)); showMenu(m); }
    if (p) openPanel(p);
  };
  showMenu('live');
}
function showMenu(key) {
  UI.menu = key;
  document.querySelectorAll('#tabs [data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === key));
  const list = Object.keys(B).filter(k => B[k].menu === key);
  $('#items').innerHTML = list.map(k => {
    const d = B[k], cost = Object.keys(d.cost).map(c => `${RES[c].icon}${d.cost[c]}`).join(' ') || '無料';
    return `<button class="item" data-b="${k}" title="${d.desc}"><img src="${UI.thumbs[k]}"><span>${d.name}</span><small>${cost}</small></button>`;
  }).join('');
  $('#items').onclick = (e) => { const b = e.target.closest('[data-b]'); if (b) startPlace(b.dataset.b); };
}
function startPlace(t) {
  UI.place = { type: t }; UI.sel = null;
  document.querySelectorAll('.item').forEach(b => b.classList.toggle('on', b.dataset.b === t));
  hint(`${B[t].name}：${zoneWhy(t).replace('にしか作れません', 'に置けます').replace('建ててください（氾濫原・工事区域は不可）', '置けます')}。右クリックかEscでやめる`);
  tutCheck();
}
function cancelPlace() { UI.place = null; document.querySelectorAll('.item').forEach(b => b.classList.remove('on')); hint(''); }
function hint(t) { const h = $('#hint'); h.textContent = t; h.style.display = t ? 'block' : 'none'; }

// ===== パネル =====
function openPanel(kind, obj) {
  UI.panel = { kind, obj }; if (kind !== 'bld') UI.sel = null;
  $('#panel').style.display = 'block'; renderPanel(); tutCheck();
}
function closePanel() { UI.panel = null; UI.sel = null; $('#panel').style.display = 'none'; }
function renderPanel() {
  if (!UI.panel) return;
  const { kind, obj } = UI.panel; let h = '';
  if (kind === 'bld') { if (!G.bld.includes(obj)) return closePanel(); h = panelBld(obj); }
  else if (kind === 'pyramid') h = panelPyr();
  else if (kind === 'jobs') h = panelJobs();
  else if (kind === 'overview') h = panelOverview();
  else if (kind === 'harbor') h = panelHarbor();
  else if (kind === 'vill') h = panelVill();
  $('#panelBody').innerHTML = h;
  if (G.tutOn) coachHighlight(); else if (advCur) advHighlight();   // 書きかえで光が消えないように
}
function panelBld(b) {
  const d = B[b.t];
  let h = `<h2><img src="${UI.thumbs[b.t]}">${d.name}</h2><p class="desc">${d.desc}</p>`;
  if (b.built < 1) {
    h += `<div class="row">工事中 ${Math.round(b.built * 100)}% ${bar(b.built)}</div><p class="note">工事の人手（「建てる」の仕事）：${b.w}人 / 10人</p>`;
  } else if (d.jobs) {
    const dem = b.t === 'field' ? fieldSlots(b, doyOf()) : d.jobs;
    h += `<div class="row">働き手 <b>${b.w}</b> 人（いま必要 ${Math.min(dem, b.want)}）</div>
      <div class="row">上限 <button data-act="want" data-v="-10">−10</button><button data-act="want" data-v="-1">−</button> <b>${b.want}</b> <button data-act="want" data-v="1">＋</button><button data-act="want" data-v="10">＋10</button> <small>/ 最大 ${d.jobs}</small></div>`;
  }
  const E = eff();
  if (b.built >= 1) switch (b.t) {
    case 'field': {
      const s = b.d, doy = doyOf();
      let st = fieldFlooded(b) ? '水の下（増水でナイルの泥が運ばれている）' : s.grow >= 1 ? (s.harv >= 1 ? '刈り入れ済み' : `刈り入れ中 ${Math.round(s.harv * 100)}%`) : s.sow > 0 ? `育っている（種まき ${Math.round(s.sow * 100)}%・生長 ${Math.round(s.grow * 100)}%）` : (doy >= 95 && doy < 215 ? '種まきを待っている' : s.stub ? '刈り株が残る休耕地' : '乾いた畑（次の増水を待つ）');
      h += `<div class="row">状態：<b>${st}</b></div><div class="row">今年、水をかぶった：<b>${s.water ? 'はい' : 'いいえ（実りは15%しかない）'}</b></div>`;
      h += `<p class="note">見込み収穫：約${fmt(1500 * (s.water ? 1 : 0.15) * Math.max(s.sow, 0))}袋（種まきの量しだい）。畑1枚で村人およそ40人分の1年の食べ物。</p>`;
      break;
    }
    case 'quarry': h += `<div class="row">今日の切り出し：約${(b.w * 0.25 * E * (G.res.tools > 0.5 ? 1 : 0.3)).toFixed(1)}個/日</div><div class="row">たがねの消耗：${(b.w * 0.004).toFixed(2)}本/日 　在庫 ${fmt(G.res.tools)}本</div>${G.res.tools < 1 ? '<p class="warn">たがねが無い！ 銅の工房で作ろう。</p>' : ''}`; break;
    case 'bakery': case 'brewery': h += `<div class="row">作れる量：最大${Math.round(b.w * 60 * E)}${b.t === 'bakery' ? '個' : '壺'}/日（穀物${(b.w * 3 * E).toFixed(0)}袋）</div><p class="note">在庫が「みんなの40日分」を超えると手を休める。</p>`; break;
    case 'granary': h += `<div class="row">倉全体の容量：${fmt(storeCap())}袋　いま ${fmt(G.res.grain)}袋</div>`; break;
    case 'house': h += `<div class="row">住まい：20人</div>`; break;
    case 'barracks': h += `<div class="row">宿舎全体：${campCap()}人分　いま ${G.conscripts}人</div><p class="note">賦役の労働者は増水期（アケト第1月の9日目）に来て、水が引くと帰る。ピラミッドの仕事だけをする。</p>`; break;
    case 'harbor': h += `<button class="big" data-act="harbor">⛵ 港の注文を開く</button>`; break;
    case 'coppersmith': h += `<div class="row">銅 ${fmt(G.res.copper)}デベン → たがね ${fmt(G.res.tools)}本</div>`; break;
    case 'carpentry': h += `<div class="row">杉材 ${fmt(G.res.wood)}本 → ソリ ${G.res.sledges.toFixed(1)}台</div>`; break;
  }
  h += `<div class="row end"><button class="danger" data-act="demolish">取りこわす</button></div>`;
  return h;
}
function panelPyr() {
  const p = G.pyr, a = p.assigned, E = eff();
  let h = `<h2>△ 王の永遠の家（大ピラミッド）</h2>`;
  const done = LAYER.slice(0, p.layer).reduce((s, L) => s + L.core + L.casing, 0) + p.core + p.casing;
  h += `<div class="row">いまの工程：<b>${phaseName()}</b></div>`;
  h += `<div class="row">積んだ石：<b>${fmt(done)}</b> / ${fmt(TOTAL_CORE + TOTAL_CASING)}個 ${bar(done / (TOTAL_CORE + TOTAL_CASING))}</div>`;
  if (p.phase === 'survey') h += `<div class="row">測量・整地 ${Math.round(p.survey / SURVEY_WORK * 100)}% ${bar(p.survey / SURVEY_WORK, '#7aa0c0')}</div><p class="note">現場の3つの組（運搬・積み上げ・傾斜路）がみんなで、岩盤を水平に削り、星で真北を測っている。</p>`;
  if (p.phase === 'build') {
    const L = LAYER[p.layer];
    h += `<h3>第${p.layer + 1}段 / ${PYR.layers}段 ${LAYER_NOTE[p.layer] ? `<small>— ${LAYER_NOTE[p.layer]}</small>` : ''}</h3>
      <div class="row">核石 ${fmt(p.core)} / ${fmt(L.core)} ${bar(p.core / L.core)}</div>
      <div class="row">化粧石 ${fmt(p.casing)} / ${fmt(L.casing)} ${bar(p.casing / L.casing, '#e8e0cc')}</div>` +
      (L.granite ? `<div class="row">花崗岩の梁 ${Math.floor(p.granitePl)} / ${L.granite} ${bar(p.granitePl / L.granite, '#b4645a')}</div>` : '') +
      `<div class="row">傾斜路：<b>${p.ramp}段目</b>の高さ（長さ 約${Math.round(rampLenTiles() * 16)}m）${p.ramp < p.layer ? ' <span class="warn">← 届いていない！</span>' : ''}</div>`;
    if (p.ramp < Math.min(PYR.layers, p.layer + 2)) { const R = LAYER[p.ramp]; h += `<div class="row small">次の傾斜路 ${bar(p.rampWork / R.ramp, '#9c7a55')} <small>（レンガ${R.rampBricks}山・${R.ramp}人日）</small></div>`; }
  }
  if (p.phase === 'cap') h += `<div class="row">頂上石 ${bar(p.cap / CAP_WORK, '#f2c94c')}</div>`;
  if (p.phase === 'polish') h += `<div class="row">化粧石の仕上げ・傾斜路の撤去 ${bar(p.polish / POLISH_WORK, '#efe5cc')}</div>`;
  // 組
  const crew = (k, name, note) => `<div class="crew"><div><b>${name}</b><small>${note}</small></div><div class="ctl"><button data-act="crew" data-k="${k}" data-v="-50">−50</button><button data-act="crew" data-k="${k}" data-v="-10">−10</button><b>${p.crew[k]}</b><button data-act="crew" data-k="${k}" data-v="10">＋10</button><button data-act="crew" data-k="${k}" data-v="50">＋50</button></div><div class="got">いま ${a[k]}人</div></div>`;
  h += `<h3>現場の組（人数の上限を決める）</h3>` + crew('haul', '運搬組', 'ソリ1台に20人') + crew('set', '積み上げ組', 'てこと泥で石を据える') + crew('ramp', '傾斜路組', 'レンガで傾斜路をのばす');
  const qw = G.bld.filter(b => b.t === 'quarry').reduce((s, b) => s + b.w, 0);
  h += `<div class="row small">石切り場：${G.bld.filter(b => b.t === 'quarry').length}か所・${qw}人（建物を選んで上限を変えられる）</div>`;
  if (p.phase === 'build') {
    const used = Math.min(Math.floor(G.res.sledges), Math.floor(a.haul / 20)), trips = 9 / (1 + (rampLenTiles() + 4) / 6);
    const qOut = G.avg.stone || 0, hCap = used * trips * E, sCap = a.set * 0.5 * E;
    h += `<h3>1日あたり</h3><table class="flow"><tr><td>切り出し</td><td>${qOut.toFixed(0)}個</td><td>${bar(qOut / Math.max(qOut, hCap, sCap, 1), '#d6c49c')}</td></tr>
      <tr><td>運べる量</td><td>${hCap.toFixed(0)}個</td><td>${bar(hCap / Math.max(qOut, hCap, sCap, 1), '#a87a4a')}</td></tr>
      <tr><td>据えられる量</td><td>${sCap.toFixed(0)}個</td><td>${bar(sCap / Math.max(qOut, hCap, sCap, 1), '#7aa0c0')}</td></tr></table>`;
    h += `<div class="row small">ソリ：${G.res.sledges.toFixed(1)}台（運搬組${a.haul}人なら${Math.ceil(a.haul / 20)}台いる）・1台1日 ${trips.toFixed(1)}往復</div>`;
    h += `<div class="row small">現場の石置き場：核石 ${fmt(G.site.stone)}・化粧石 ${fmt(G.site.casing)}・花崗岩 ${Math.floor(G.site.granite)}</div>`;
    h += `<div class="row small">石切り場の石置き場：${fmt(G.res.stone)}個 　港の化粧石：${fmt(G.res.casing)} 　花崗岩：${Math.floor(G.res.granite)}</div>`;
    const tips = [];
    if (used < Math.floor(a.haul / 20)) tips.push('ソリが足りない。木工所でソリを作ろう。');
    if (p.ramp < p.layer) tips.push('傾斜路が今の段に届いていないので、石を積めない！ 傾斜路組を増やし、レンガを用意しよう。');
    if (G.res.casing + G.site.casing < 1 && p.casing < LAYER[p.layer].casing) tips.push('化粧石が無い。港でトゥーラの化粧石を注文しよう。');
    if (LAYER[p.layer].granite && G.res.granite + G.site.granite < 1 && p.granitePl < LAYER[p.layer].granite) tips.push('この段には花崗岩の梁が要る。港でアスワン花崗岩を注文しよう。');
    if (qOut < Math.min(hCap, sCap) * 0.7) tips.push('切り出しが一番遅い。石切り場を増やすか人を増やそう。');
    else if (hCap < Math.min(qOut, sCap) * 0.7) tips.push('運搬が一番遅い。運搬組とソリを増やそう。');
    else if (sCap < Math.min(qOut, hCap) * 0.7) tips.push('据え付けが一番遅い。積み上げ組を増やそう。');
    if (G.res.tools < 1 && qw > 0) tips.push('たがねが無いので、石切りが3割の速さに落ちている。');
    if (tips.length) h += `<div class="tips">${tips.map(t => `<p>⚠ ${t}</p>`).join('')}</div>`;
  }
  return h;
}
function panelJobs() {
  let h = `<h2>⚒ 仕事の割り振り</h2><p class="desc">働ける村人（人口の6割）を、上の仕事から順に割り当てる。賦役の労働者はピラミッドの仕事にだけつく。</p>`;
  h += `<div class="row">働ける村人 <b>${G.workforce || 0}</b> 人・仕事のない人 <b>${G.idle || 0}</b> 人</div>`;
  if (G.conscripts) h += `<div class="row">賦役の労働者 <b>${G.conscripts}</b> 人（手の空いた人 ${G.idleCons || 0}）</div>`;
  h += `<table class="jobs">`;
  G.prio.forEach((c, i) => {
    const j = G.jobs[c] || { need: 0, got: 0 };
    h += `<tr><td class="n">${i + 1}</td><td><b>${CATS[c].name}</b><br><small>${CATS[c].desc}</small></td><td>${j.got} / ${j.need}<br>${bar(j.need ? j.got / j.need : 1, j.got < j.need ? '#c0603a' : '#6a9a4a')}</td><td><button data-act="prio" data-i="${i}" data-v="-1">▲</button><button data-act="prio" data-i="${i}" data-v="1">▼</button></td></tr>`;
  });
  h += `</table>`;
  h += `<div class="row"><label><input type="checkbox" data-act="rest" ${G.rest ? 'checked' : ''}> 10日に1度の休みの日（仕事は少し減るが、士気が上がる）</label></div>`;
  h += `<p class="note">増水期は畑の仕事がなくなるので、農民の手が空く。その人たちをピラミッドにまわせる。</p>`;
  return h;
}
function panelOverview() {
  const A = G.avg, cons = G.pop + G.conscripts;
  let h = `<h2>📜 村のようす</h2>`;
  h += `<div class="row">村人 <b>${G.pop}</b> 人（住まい ${housing()} 人分）</div><div class="row">賦役 <b>${G.conscripts}</b> 人（宿舎 ${campCap()} 人分）</div>`;
  h += `<h3>食べ物（1日あたり・平均）</h3><table class="flow">
    <tr><td>🍞 パン</td><td>作る ${fmt(A.bread || 0)}</td><td>いる ${fmt(cons - (G.food ? G.food.fish : 0))}</td></tr>
    <tr><td>🍺 ビール</td><td>作る ${fmt(A.beer || 0)}</td><td>いる ${fmt(cons)}</td></tr>
    <tr><td>🐟 干し魚</td><td>とる ${fmt(A.fish || 0)}</td><td>食べる ${fmt(G.food ? G.food.fish : 0)}</td></tr>
    <tr><td>🌾 穀物</td><td>使う ${fmt(A.grainUse || 0)}</td><td>在庫 ${Math.round(G.res.grain / Math.max(1, A.grainUse || 1))}日分</td></tr></table>`;
  h += `<p class="note">穀物は秋（シェムウ）の刈り入れでまとめて入る。1年分を倉にためておこう。毎月、王の倉から穀物と銅が届く（王の信頼しだいで増減）。</p>`;
  const M = G.moraleParts || {}, nm = { base: 'もともと', beer: 'ビール', food: '食べ物', fish: '魚のおかず', shrine: '祠と神官', palms: 'ヤシの木陰', rest: '休みの日', crowd: '家が狭い', camp: '宿舎が狭い', work: 'ピラミッドの仕事が多すぎ', grief: '仲間の死', ev: 'できごと', vill: 'ヘヌトの歌' };
  h += `<h3>士気 ${Math.round(G.morale)}</h3><div class="parts">` + Object.keys(M).map(k => `<span class="${M[k] < 0 ? 'neg' : ''}">${nm[k]} ${M[k] > 0 ? '+' : ''}${M[k]}</span>`).join('') + `</div>`;
  h += `<h3>健康 ${Math.round(G.health)}</h3><p class="note">食べ物・医者・家の広さで決まる。けがは石切り場と現場で起きる。これまでの死者 ${G.stats.deaths}人。</p>`;
  h += `<h3>👑 王の信頼 ${Math.round(G.trust)}（${trustWord(G.trust)}）</h3><p class="note">王の倉からの配給 ×${trustMul().toFixed(2)}（毎月 穀物${Math.round(500 * trustMul())}袋・銅${Math.round(6 * trustMul())}デベン）、賦役の人数 ×${(0.6 + G.trust / 150).toFixed(2)}。命令を果たす・段を積むと上がる。</p>`;
  if (G.ev && G.ev.task) h += `<div class="row">📜 王の命令：<b>${G.ev.task.name}</b>（あと${Math.max(0, G.ev.task.due - G.day)}日）</div>`;
  if (G.ev && G.ev.mods.length) { const seen = {}; h += `<h3>いま続いていること</h3>` + G.ev.mods.filter(o => o.name && !seen[o.name] && (seen[o.name] = 1)).map(o => `<div class="row small">・${o.name}（あと${o.until - G.day}日）</div>`).join(''); }
  h += `<h3>今年のナイル</h3><div class="row">増水：<b>${G.flood.name}</b></div>`;
  return h;
}
function panelHarbor() {
  let h = `<h2>⛵ 港の注文</h2><p class="desc">穀物で支払って、船で取り寄せる。増水期は船が台地のすぐ下まで来られるので早い。港1つで3隻まで。</p>`;
  if (!harborCount()) h += `<p class="warn">港がない。「材料」から水辺に港を建てよう。</p>`;
  for (const k in ORDERS) {
    const o = ORDERS[k], days = seasonOf() === 0 ? o.flood : o.days;
    h += `<div class="order"><div><b>${RES[k].icon} ${o.name}</b> ${fmt(o.amount)}${RES[k].unit}<br><small>${o.desc} 約${days}日</small><br><small>在庫 ${fmt(G.res[k])}</small></div>
      <div><button data-act="order" data-k="${k}">🌾${o.cost}で注文</button><label class="auto"><input type="checkbox" data-act="auto" data-k="${k}" ${G.auto[k] ? 'checked' : ''}>自動</label></div></div>`;
  }
  if (G.orders.length) h += `<h3>航海中の船</h3>` + G.orders.map(o => `<div class="row small">${ORDERS[o.k].name} ${bar(1 - o.left / o.total, '#3f86a8')} あと${Math.ceil(o.left)}日</div>`).join('');
  h += `<p class="note">「自動」にすると、少なくなったとき穀物に余裕があれば勝手に注文する。</p>`;
  return h;
}
function panelClick(e) {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const act = t.dataset.act, o = UI.panel && UI.panel.obj;
  if (act === 'want') { const d = B[o.t]; o.want = clamp(o.want + (+t.dataset.v), 0, d.jobs); }
  else if (act === 'crew') { const k = t.dataset.k; G.pyr.crew[k] = clamp(G.pyr.crew[k] + (+t.dataset.v), 0, 20000); assignJobs(); }
  else if (act === 'prio') { const i = +t.dataset.i, j = i + (+t.dataset.v); if (j >= 0 && j < G.prio.length) { [G.prio[i], G.prio[j]] = [G.prio[j], G.prio[i]]; assignJobs(); } }
  else if (act === 'rest') { G.rest = t.checked; }
  else if (act === 'talk') talkTo(t.dataset.v);
  else if (act === 'order') { placeOrder(t.dataset.k); tutCheck(); }
  else if (act === 'auto') { G.auto[t.dataset.k] = t.checked; }
  else if (act === 'harbor') { openPanel('harbor'); return; }
  else if (act === 'demolish') { if (confirm(`${B[o.t].name}を取りこわしますか？（材料の一部が戻ります）`)) { removeBuilding(o); closePanel(); } return; }
  renderPanel();
}

// ===== ログ =====
UI.onLog = function (text, kind) {
  const el = $('#log'); const d = document.createElement('div'); d.className = 'l ' + kind; d.textContent = text;
  el.prepend(d); while (el.children.length > 5) el.lastChild.remove();
  if (kind === 'big') toast(text);
};
function toast(t) {
  const el = $('#toast'); el.textContent = t; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}
UI.finished = function () {
  toast('大ピラミッド完成！ 王クフの永遠の家が、白く輝いて立っている。（次の王の物語は、つぎの段階で）');
};

// ===== ミニマップ =====
let miniBase = null;
function buildMini() {
  const c = document.createElement('canvas'); c.width = MAP_W * 2; c.height = MAP_H * 2; const g = c.getContext('2d');
  const col = ['#d6b47c', '#c9ad84', '#ddd0b0', '#5e4a34', '#2f6474', '#3a7484', '#5e7034'];
  for (let v = 0; v < MAP_H; v++) for (let u = 0; u < MAP_W; u++) { g.fillStyle = col[terrainAt(u, v)]; g.fillRect(u * 2, v * 2, 2, 2); }
  miniBase = c;
}
function drawMini() {
  const c = $('#mini'), g = c.getContext('2d'), W = c.width, H = c.height;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  // 菱形に変形して描く
  const s = W / (MAP_W + MAP_H) ; g.setTransform(s, s / 2, -s, s / 2, W / 2, 2);
  g.drawImage(miniBase, 0, 0, MAP_W, MAP_H);
  if (G.flood.level > 0.02) { g.fillStyle = 'rgba(60,120,140,0.85)'; for (let v = 0; v < MAP_H; v += 1) { const a = floodEdgeU(v + 0.5, G.flood.level), e = floodEdgeE(v + 0.5, G.flood.level); g.fillRect(a, v, riverStart(v + 0.5) - a, 1.05); g.fillRect(riverEnd(v + 0.5), v, e - riverEnd(v + 0.5), 1.05); } }
  for (const b of G.bld) { const d = B[b.t]; g.fillStyle = b.t === 'field' ? '#7aa043' : b.t === 'quarry' ? '#fff' : '#8a4a2a'; g.fillRect(b.x, b.y, d.w, d.h); }
  g.fillStyle = '#f2e6c8'; const it = PYR.size * 0.1; g.fillRect(PYR.u0, PYR.v0, PYR.size, PYR.size);
  // 視界
  const corners = [[0, 0], [VIEW.w, 0], [VIEW.w, VIEW.h], [0, VIEW.h]].map(([x, y]) => S2W(x, y, 0));
  g.strokeStyle = '#fff'; g.lineWidth = 0.6; g.beginPath(); corners.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke();
}
