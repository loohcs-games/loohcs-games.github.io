// ============================================================
// 画面表示（状態を読んで HTML を作るだけ。計算は engine に任せる）
// ============================================================
(function () {
  const E = NA.engine, A = E.actions, C = NA.CONFIG, fmt = E.fmt;
  const $app = document.getElementById('app');
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const R = Math.round;
  const PRICE = { low: '低', mid: '中', high: '高' };
  const WAGE = { low: '低め', mid: '相場', high: '高め' };
  const LOCS = Object.keys(C.LOCATIONS);

  const U = {
    s: null, screen: 'title', view: 'dash', bizId: null, shopTab: 'home', modal: null, toast: null, auto: 1,
    create: { sei: '', mei: '', starter: 'ramen', location: 'residential', talent: 'business' },
    entryLoc: {}, learnStat: 'business', reportAgg: null, afterEvents: null,
  };
  NA.ui = U;

  // ---------------- 共通部品 ----------------
  const yen = n => `<span class="num">${esc(fmt(n))}</span>`;
  const signed = n => `<span class="num ${n >= 0 ? 'pos' : 'neg'}">${n >= 0 ? '+' : ''}${esc(fmt(n))}</span>`;
  const arrow = (now, prev) => {
    if (prev == null) return '<span class="trend sub">―</span>';
    const d = now - prev; const th = Math.max(Math.abs(prev) * 0.03, 10000);
    if (d > th) return '<span class="trend pos" title="先月より増">▲</span>';
    if (d < -th) return '<span class="trend neg" title="先月より減">▼</span>';
    return '<span class="trend sub" title="横ばい">▶</span>';
  };
  const bar = (v, color) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, v))}%;${color ? `background:${color}` : ''}"></i></div>`;
  const badge = I => `<span class="badge" style="background:${I.color}">${esc(I.icon)}</span>`;
  const repColor = v => v >= 0 ? 'var(--pos)' : 'var(--neg)';
  const diverge = v => { const w = Math.abs(v) / 2; return `<div class="diverge"><i style="${v >= 0 ? `left:50%;width:${w}%` : `right:50%;width:${w}%`};background:${repColor(v)}"></i></div>`; };
  const dateStr = s => `${s.year}年${s.month}月`;
  function btn(label, act, data = {}, opt = {}) {
    const attrs = Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
    return `<button class="btn ${opt.cls || ''}" data-a="${act}" ${attrs} ${opt.disabled ? 'disabled' : ''} ${opt.title ? `title="${esc(opt.title)}"` : ''}>${label}${opt.cost != null ? `<span class="cost">${esc(opt.cost)}</span>` : ''}</button>`;
  }
  function seg(options, current, act, data = {}) {
    const attrs = Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
    return `<div class="seg" role="group">${options.map(([v, l]) => `<button class="${v === current ? 'on' : ''}" data-a="${act}" data-v="${esc(v)}" ${attrs} aria-pressed="${v === current}">${esc(l)}</button>`).join('')}</div>`;
  }
  function toast(msg, ng) { U.toast = { msg, ng, t: Date.now() }; renderToast(); clearTimeout(U._tt); U._tt = setTimeout(() => { U.toast = null; renderToast(); }, 3200); }
  function renderToast() {
    let el = document.getElementById('toast');
    if (!U.toast) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
    el.className = 'toast' + (U.toast.ng ? ' ng' : ''); el.textContent = U.toast.msg;
  }
  function run(r) { if (!r) return; toast(r.msg, !r.ok); render(); return r; }

  // ---------------- 画面の振り分け ----------------
  function render() {
    let html = '';
    if (U.screen === 'title') html = titleScreen();
    else if (U.screen === 'create') html = createScreen();
    else if (U.screen === 'ending') html = endingScreen();
    else html = gameScreen();
    $app.innerHTML = html + (U.modal ? modalHtml() : '');
    mountCity();
    if (U.modal && U._focusModal) { const b = $app.querySelector('.modal .choice, .modal .btn.primary'); if (b) b.focus({ preventScroll: true }); U._focusModal = false; }
  }

  // ---------------- タイトル ----------------
  function titleScreen() {
    const auto = NA.save.read('auto');
    const slots = NA.save.list().filter(x => x.info);
    return `<div class="title-screen"><div class="title-card">
      <div style="opacity:.7;letter-spacing:.3em;font-size:13px">経営 × 人生シミュレーション</div>
      <h1>成り上がり一代記</h1>
      <p class="lead">22歳、手元に100万円。屋台ひとつから灯浦の街に名を刻め。<br>稼ぐのも、使うのも、面白い。</p>
      ${NA.scenes.skyline()}
      ${btn('はじめから', 'newGame', {}, { cls: 'accent' })}
      ${auto && auto.meta ? btn(`つづきから<span class="cost">${esc(auto.meta.name)}・${auto.meta.year}年${auto.meta.month}月（${auto.meta.age}歳）</span>`, 'loadSlot', { slot: 'auto' }, { cls: 'ghost' }) : ''}
      ${slots.filter(x => x.slot !== 'auto').length ? `<div class="slotlist">${slots.filter(x => x.slot !== 'auto').map(x => `<div class="slot"><div class="grow"><b>スロット${x.slot}</b>　${esc(x.info.name)}<br><small style="color:#cdd">${x.info.year}年${x.info.month}月・${x.info.age}歳・会社の価値 ${esc(fmt(x.info.value))}${x.info.ended ? '・完結' : ''}</small></div>${btn('読み込む', 'loadSlot', { slot: x.slot }, { cls: 'small' })}</div>`).join('')}</div>` : ''}
      ${!NA.save.available() ? '<p style="font-size:13px;opacity:.8;margin-top:16px">※この環境ではブラウザ保存が使えません。セーブ・設定の画面から「書き出し」で控えを取ってください。</p>' : ''}
      ${btn('セーブデータを読み込む（書き出したテキスト）', 'openImport', {}, { cls: 'ghost' })}
      ${btn(`エンディング図鑑<span class="cost">${NA.s4 ? NA.s4.seen().filter(id => NA.ENDINGS[id]).length : 0}／${Object.keys(NA.ENDINGS).length}</span>`, 'openGallery', {}, { cls: 'ghost' })}
      <p style="margin-top:18px"><a href="../../" style="color:#f3efe6;opacity:.8">← ゲーム一覧にもどる</a></p>
    </div></div>`;
  }

  // ---------------- キャラクター作成 ----------------
  function createScreen() {
    const c = U.create;
    const starters = Object.values(NA.INDUSTRIES).filter(i => i.starter);
    const I = NA.INDUSTRIES[c.starter];
    return `<div class="create">
      <h1 style="font-size:30px">あなたの一代記をはじめる</h1>
      <p class="sub">2000年4月、灯浦市。名前と、最初の商売と、得意なことを決めてください。</p>
      <h2>名前</h2>
      <div class="grid2"><label>姓<input type="text" id="in-sei" maxlength="6" value="${esc(c.sei)}" placeholder="例：日向"></label><label>名<input type="text" id="in-mei" maxlength="6" value="${esc(c.mei)}" placeholder="例：陽介"></label></div>
      <h2>最初の商売</h2>
      <div class="grid3">${starters.map(s => `<button class="pick ${c.starter === s.id ? 'on' : ''}" data-a="createPick" data-k="starter" data-v="${s.id}">
        <h3>${badge(s)} ${esc(s.short)}${s.id === 'ramen' ? 'の屋台' : s.id === 'furugi' ? '屋' : ''}</h3>
        <p style="margin:8px 0 4px">${esc(s.pitch)}</p><span class="tag">勝負どころ：${esc(s.feel)}</span></button>`).join('')}</div>
      <h2>最初の場所</h2>
      <div class="locopt">${LOCS.map(l => { const L = C.LOCATIONS[l]; const rent = I.rentBase * L.rent * C.FIRST_SITE.rent; return `<button class="pick ${c.location === l ? 'on' : ''}" data-a="createPick" data-k="location" data-v="${l}"><b>${L.name}</b><br><small>${esc(L.area)}</small><br><span class="num">家賃 月${esc(fmt(rent))}</span><br><small>人通り ×${L.traffic}</small></button>`; }).join('')}</div>
      <p class="sub" style="font-size:13px">人通りが多いほど客は増えるが、家賃も重い。最初の${esc(I.firstSiteWord)}は開業費込みで始められる。</p>
      <h2>得意なこと（+25）</h2>
      <div class="cards">${E.STAT_KEYS.map(k => `<button class="pick ${c.talent === k ? 'on' : ''}" data-a="createPick" data-k="talent" data-v="${k}"><b>${E.STAT_NAMES[k]}</b><br><small>${{ business: '売上と特別な行動の成功率が上がる', charm: '従業員の士気が上がりやすい', negotiation: '家賃と出店費が安くなる', eye: '仕入れが安く、掘り出し物に強い', vitality: 'ストレスと老いに強く、長生きしやすい' }[k]}</small></button>`).join('')}</div>
      <div class="row" style="margin-top:28px">${btn('タイトルへ', 'toTitle', {}, { cls: 'ghost' })}<div class="grow"></div>${btn('この人生で始める', 'startGame', {}, { cls: 'primary' })}</div>
    </div>`;
  }

  // ---------------- ゲーム画面 ----------------
  const NAV = [
    ['city', '街', '街'], ['dash', 'ダッシュボード', '総'], ['biz', '事業', '業'], ['new', '新規事業', '新'], ['people', '人材', '人'], ['network', '人脈', '縁'],
    ['life', '暮らし', '家'], ['family', '家族', '族'], ['donate', '寄付・財団', '寄'], ['honor', '名誉', '誉'], ['shop', 'ショップ', '買'], ['finance', '財務', '財'], ['menu', 'セーブ・設定', '設'],
  ];

  function gameScreen() {
    const s = U.s; const pa = E.personalAssets(s); const pl = s.player;
    const views = { city: cityView, dash: dashView, biz: bizView, new: newView, people: peopleView, network: networkView, life: lifeView, family: familyView, honor: honorView, donate: donateView, shop: shopView, finance: financeView, menu: menuView };
    const pts = E.inspectPoints(s);
    return `<div class="app">
      <header class="topbar">
        <div class="date">${dateStr(s)}</div>
        <div class="stat"><b>${Math.floor(pl.age)}歳</b><span>${(s.generation || 1) > 1 ? `${s.generation}代目 ` : ''}${esc(pl.sei)} ${esc(pl.mei)}</span></div>
        <div class="stat"><b class="num">${esc(fmt(s.company.cash))}</b><span>会社の現金</span></div>
        <div class="stat"><b class="num">${esc(fmt(pa.total))}</b><span>個人資産</span></div>
        <div class="stat"><b>${R(pl.health)}</b><span>健康</span><div class="mini"><i style="width:${pl.health}%"></i></div></div>
        <div class="stat"><b>${R(pl.happy)}</b><span>幸福度</span><div class="mini"><i style="width:${pl.happy}%"></i></div></div>
        <div class="stat"><b>${R(pl.stress)}</b><span>ストレス</span><div class="mini"><i style="width:${pl.stress}%"></i></div></div>
      </header>
      <nav class="side">${NAV.map(([v, l, ic, st]) => `<button class="tab ${U.view === v ? 'on' : ''}" data-a="nav" data-v="${v}"><span class="ic">${ic}</span>${l}${st ? `<span class="lock tag lock">段階${st}</span>` : ''}</button>`).join('')}</nav>
      <main class="main">${views[U.view]()}</main>
      <footer class="footer">
        <label class="info">月送り <select id="auto-sel" style="width:auto;min-height:40px;padding:6px 8px">
          ${[[1, '1か月ずつ'], [3, '3か月ごと'], [6, '半年ごと'], [12, '1年ごと']].map(([v, l]) => `<option value="${v}" ${U.auto === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <span class="info">視察 ${s.monthly.inspectUsed}/${pts}</span>
        <div class="grow"></div>
        ${s.crisis ? btn('資金ショート！ 対処する', 'openCrisis', {}, { cls: 'accent next' }) : btn(U.auto > 1 ? `次へ（${U.auto}か月）▶` : '次の月へ ▶', 'next', {}, { cls: 'primary next' })}
      </footer>
    </div>`;
  }

  // ---------------- ダッシュボード ----------------
  function banners(s) {
    const b = [];
    if (s.crisis) b.push(`<div class="banner danger"><b>資金ショート</b>会社の現金がマイナスです。対処しないと月を進められません。${btn('対処する', 'openCrisis', {}, { cls: 'small accent' })}</div>`);
    else if (s.warning) b.push(`<div class="banner warn"><b>資金繰り注意</b>${esc(s.warning)}。${btn('財務を見る', 'nav', { v: 'finance' }, { cls: 'small' })}</div>`);
    if (s.player.stress >= 70) b.push(`<div class="banner danger"><b>ストレス危険域</b>このままでは倒れます。休暇を取るか、別荘や内装で回復量を増やしましょう。${btn('暮らしへ', 'nav', { v: 'life' }, { cls: 'small' })}</div>`);
    else if (s.player.health < 35) b.push(`<div class="banner warn"><b>健康に注意</b>体が悲鳴をあげています。</div>`);
    if (s.disaster && s.disaster.active && !s.disaster.donated) b.push(`<div class="banner info"><b>災害支援を受付中</b>早く寄付するほど効果が大きい。${btn('寄付へ', 'nav', { v: 'donate' }, { cls: 'small' })}</div>`);
    if (s.player.age >= C.RETIRE_MIN_AGE) b.push(`<div class="banner info">${C.RETIRE_MIN_AGE}歳を過ぎた。いつでも引退して、一代記を締めくくれる（セーブ・設定の画面）。その前に、家族の画面で後継者を指名しておこう。</div>`);
    return b.join('');
  }

  function dashView() {
    const s = U.s; const r = s.lastReport;
    const V = E.companyValue(s); const pa = E.personalAssets(s);
    const econ = s.economy.value;
    const econLabel = econ > 0.5 ? '好況' : econ > 0.15 ? 'やや好況' : econ > -0.15 ? '平常' : econ > -0.5 ? 'やや不況' : '不況';
    const pts = E.inspectPoints(s);
    return `${banners(s)}
    <div class="kpis">
      <div class="kpi"><span>先月の利益（税引前）</span><b class="${r && r.profit < 0 ? 'neg' : ''}">${r ? esc(fmt(r.profit)) : '―'}</b></div>
      <div class="kpi"><span>会社の価値</span><b>${esc(fmt(V))}</b></div>
      <div class="kpi"><span>総資産（会社＋個人）</span><b>${esc(fmt(V + pa.total))}</b></div>
      <div class="kpi"><span>景気</span><b class="${econ >= 0 ? 'pos' : 'neg'}">${econLabel}</b></div>
    </div>
    <div class="dash">
      <div class="stack">
        <div class="panel">
          <div class="row" style="margin-bottom:10px"><h3 style="margin:0">事業の一覧</h3><div class="grow"></div><small>視察ポイント ${s.monthly.inspectUsed}/${pts}</small></div>
          ${s.businesses.length ? s.businesses.map(b => {
            const I = NA.INDUSTRIES[b.industry]; const st = E.stageOf(b); const last = b.last; const hist = b.profitHist; const prev = hist.length > 1 ? hist[hist.length - 2] : null;
            const done = s.monthly.inspected.includes(b.id);
            return `<div class="bizrow" data-a="selBiz" data-id="${b.id}" role="button" tabindex="0">
              ${badge(I)}
              <div><b>${esc(b.name)}</b> <span class="tag">${esc(st.label)}</span>${b.share < 1 ? ' <span class="tag">共同経営</span>' : ''}
                <div class="meta"><span>${b.sites.length}${I.siteWord}</span><span>品質 ${R(b.quality)}</span><span>知名度 ${R(b.awareness)}</span><span>士気 ${R(b.morale)}</span><span>価格 ${PRICE[b.price]}</span>${(() => { const m = NA.s2.managerOf(s, b); return m ? `<span>責任者 ${esc(m.sei)}</span>` : ''; })()}${done ? '<span class="pos">視察済み</span>' : ''}</div></div>
              <div class="profit ${last && last.profit < 0 ? 'neg' : ''}">${last ? esc(fmt(last.profit * b.share)) : '開業準備中'}${last ? arrow(last.profit, prev) : ''}<div style="font-size:11px;font-weight:400" class="sub">先月の利益</div></div>
            </div>`;
          }).join('') : '<p class="sub">事業がありません。</p>'}
          <div class="row" style="margin-top:12px">${btn('事業を細かく見る', 'nav', { v: 'biz' }, { cls: 'small' })}${btn('新しい業界へ', 'nav', { v: 'new' }, { cls: 'small' })}${s.businesses.filter(b => !s.monthly.inspected.includes(b.id)).length && pts > s.monthly.inspectUsed ? btn('回れるだけ視察する', 'inspectAll', {}, { cls: 'small' }) : ''}</div>
        </div>
        <div class="panel"><h3>最近の出来事</h3>
          ${r ? `<ul class="news">${[...r.eventResults.map(e => `<b>${esc(e.title)}</b>：${esc(e.text)}`), ...r.news.map(esc)].slice(0, 8).map(x => `<li>${x}</li>`).join('')}</ul>` : '<p class="sub">まだ何も起きていない。「次の月へ」を押して最初の一か月を始めよう。</p>'}
          <h3 style="margin-top:14px">人生の歩み</h3>
          <div class="timeline">${s.chronicle.filter(c => (c.gen || 1) === (s.generation || 1)).slice(-5).reverse().map(c => `<div class="ev ${c.big ? 'big' : ''}"><span class="age">${c.age}歳</span>${esc(c.text)}</div>`).join('')}</div>
        </div>
      </div>
      <aside class="stack">
        <div class="panel"><h3>評判</h3>
          ${Object.keys(E.REP_NAMES).map(k => `<div class="repmeter"><div class="lbl"><span>${E.REP_NAMES[k]}</span><b class="num" style="color:${repColor(s.rep[k])}">${s.rep[k] >= 0 ? '+' : ''}${R(s.rep[k])}</b></div>${diverge(s.rep[k])}<small style="font-size:11px">${{ common: '客の数・人気', elite: '高級路線・ホテル・社交', industry: '採用・仕入れ・融資', politics: '許認可・補助金' }[k]}</small></div>`).join('')}
          <div class="repmeter"><div class="lbl"><span>世間の目（注目度）</span><b class="num">${R(s.attention)}</b></div>${bar(s.attention, 'var(--warn)')}<small style="font-size:11px">高いほど良いことも悪いことも大きく報道される</small></div>
        </div>
        <div class="panel"><h3>仕事の負担</h3>
          ${(() => { const w = E.workload(s); const cap = C.STRESS_CAPACITY_BASE + s.player.stats.vitality / 20; return `<div class="statline"><span>仕事量</span>${bar(w / 14 * 100, w > cap ? 'var(--neg)' : 'var(--brand)')}<span class="v">${w.toFixed(1)}</span></div><div class="statline"><span>こなせる量</span>${bar(cap / 14 * 100, 'var(--pos)')}<span class="v">${cap.toFixed(1)}</span></div><small>仕事量がこなせる量を超えると、ストレスがたまる。事業や拠点が増えるほど重くなる。部下を責任者に置いて仕事を任せると軽くなる。</small>`; })()}
        </div>
      </aside>
    </div>`;
  }

  // ---------------- 街 ----------------
  const TYPE_NAME = { tower: '高層ビル', office: 'オフィスビル', mid: '雑居ビル', apartment: 'マンション', shop: '路面店', house: '一戸建て', mall: '大型商業施設', warehouse: '倉庫', parking: 'コインパーキング' };
  const addr = t => `${NA.CITY.DISTRICTS[t.d].name}${((t.x / 6) | 0) + 1}丁目${t.y + 1}番`;
  function cityMarkers(s) {
    const m = [];
    for (const r of s.city.rivals) { const ch = E.rivalChain(r.chain); m.push({ lot: r.lot, kind: 'rival', color: ch.color, mark: ch.mark }); }
    if (s.personal.homeLot != null) m.push({ lot: s.personal.homeLot, kind: 'home', color: '#c9a227', mark: '家' });
    for (const b of s.businesses) { const I = NA.INDUSTRIES[b.industry]; for (const st of b.sites) if (st.lot != null) m.push({ lot: st.lot, kind: 'own', color: I.color, mark: I.icon }); }
    const team = s.businesses.find(b => b.industry === 'sports');
    const LM = id => NA.citygen.build(s.city.seed).landmarks.find(l => l.id === id);
    if (team) { const L = LM('stadium'); if (L) m.push({ lot: L.anchor, kind: 'own', color: NA.INDUSTRIES.sports.color, mark: NA.INDUSTRIES.sports.icon }); }
    const has = ty => s.honors.some(h => h.type === ty);
    if (has('statue')) { const L = LM('park'); if (L) m.push({ lot: L.anchor, kind: 'honor', color: '#8a6a3a', mark: '像' }); }
    if (s.honors.some(h => h.type === 'building') || has('doctor')) { const L = LM('univ'); if (L) m.push({ lot: L.anchor, kind: 'honor', color: '#23395b', mark: '記' }); }
    if (has('museum')) { const L = LM('museum'); if (L) m.push({ lot: L.anchor, kind: 'honor', color: '#b5523b', mark: '蔵' }); }
    if (s.flags.mayor) { const L = LM('cityhall'); if (L) m.push({ lot: L.anchor, kind: 'honor', color: '#2f5d50', mark: '長' }); }
    if (s.foundation && s.foundation.lot != null) m.push({ lot: s.foundation.lot, kind: 'honor', color: '#5a3e8a', mark: '団' });
    return m;
  }
  function mountCity() {
    if (U.screen !== 'game' || U.view !== 'city') return;
    const host = document.getElementById('cityhost'); if (!host) return;
    const s = U.s; const first = s.businesses.flatMap(b => b.sites).find(x => x.lot != null);
    NA.citymap.mount(host, { seed: s.city.seed, markers: cityMarkers(s), focus: first ? first.lot : s.personal.homeLot }, U.citySel, hit => { U.citySel = hit; render(); });
  }
  function donut(list, size = 150) {
    const tot = list.reduce((a, x) => a + x.count, 0) || 1; let ang = -Math.PI / 2; const R0 = size / 2 - 4, R1 = R0 * 0.58, c = size / 2;
    const seg = list.filter(x => x.count > 0).map(x => {
      const a0 = ang, a1 = ang + x.count / tot * Math.PI * 2 - 0.0001; ang = a1 + 0.0001;
      const big = a1 - a0 > Math.PI ? 1 : 0; const q = (r, a) => `${(c + r * Math.cos(a)).toFixed(1)} ${(c + r * Math.sin(a)).toFixed(1)}`;
      const mid = (a0 + a1) / 2; const pct = Math.round(x.count / tot * 100);
      return `<path d="M${q(R0, a0)} A${R0} ${R0} 0 ${big} 1 ${q(R0, a1)} L${q(R1, a1)} A${R1} ${R1} 0 ${big} 0 ${q(R1, a0)}Z" fill="${x.color}" stroke="var(--panel)" stroke-width="1.5" ${x.own ? '' : 'opacity=".85"'}/>${pct >= 7 ? `<text x="${(c + (R0 + R1) / 2 * Math.cos(mid)).toFixed(1)}" y="${(c + (R0 + R1) / 2 * Math.sin(mid) + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${pct}%</text>` : ''}`;
    }).join('');
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" class="donut">${seg || `<circle cx="${c}" cy="${c}" r="${(R0 + R1) / 2}" fill="none" stroke="var(--line)" stroke-width="${R0 - R1}"/>`}</svg>`;
  }
  function shareBlock(s, industry, loc) {
    const list = E.marketShare(s, industry, loc); const I = NA.INDUSTRIES[industry];
    return `<div class="share"><h3>${loc ? esc(NA.CITY.DISTRICTS[loc].name) : '灯浦市'}の${esc(I.short)}　店舗数シェア</h3><div class="sharebody">${donut(list)}
      <ul>${list.map(x => `<li class="${x.own ? 'own' : ''}"><span class="badge" style="background:${x.color}">${esc(x.mark)}</span><div><b style="color:${x.color}">${esc(x.name)}</b><small>${x.count}${esc(I.siteWord)}</small></div></li>`).join('')}</ul></div></div>`;
  }
  function districtInfo(s, d) {
    const D = NA.CITY.DISTRICTS[d]; const L = C.LOCATIONS[d];
    const mine = s.businesses.reduce((a, b) => a + b.sites.filter(x => x.loc === d).length, 0);
    const riv = s.city.rivals.filter(r => r.loc === d).length;
    return `<div class="dinfo"><span class="dot" style="background:${D.color}"></span><b>${esc(D.name)}</b><span class="tag">${esc(D.label)}</span><small class="sub">家賃 ×${L.rent}・人通り ×${L.traffic}・自社${mine}／競合${riv}</small></div>`;
  }
  function managerLocked() {
    return `<div class="mgr"><div class="row"><b>店長</b><span class="tag lock">段階2で解放</span></div>
      <p class="sub" style="font-size:12px;margin:4px 0 8px">段階2では部下を店長に任命し、仕事を任せられるようになる。任せた分だけ、あなたの仕事量が軽くなる。</p>
      ${['店員と給与の管理を任せる', '値段の設定を任せる', '店の宣伝を任せる', '店のトラブル対応を任せる'].map(x => `<label class="tog off"><span class="sw"></span>${x}</label>`).join('')}</div>`;
  }
  function sheetOwn(s, t, o) {
    const b = s.businesses.find(x => x.id === o.bizId); const I = NA.INDUSTRIES[b.industry]; const site = b.sites[o.i];
    const contrib = E.siteContribution(s, b, o.i); const rivals = E.rivalN(s, b.industry, site.loc);
    const per = b.last ? b.last.customers / b.sites.length : 0;
    const ref = { ramen: 2600, furugi: 900 }[b.industry];
    const level = b.model === 'stock' ? site.students / 80 : b.model === 'rent' || b.model === 'rooms' ? (b.last ? (b.model === 'rent' ? per : per / (NA.INDUSTRIES.hotel.rooms[site.loc] * 30)) : 0.5) : per / (ref || 2000);
    const inspected = s.monthly.inspected.includes(b.id); const pts = E.inspectPoints(s);
    return `<div class="sheethead">${badge(I)}<div><h2>${esc(b.name)} ${esc(NA.CITY.DISTRICTS[t.d].name)}${site.small ? `（${esc(I.firstSiteWord)}）` : ''}</h2><small class="sub">${esc(addr(t))}・${esc(t.b ? TYPE_NAME[t.b.type] : "畑")}${site.own ? '・<span class="gold">自社ビル</span>' : ''}</small></div></div>
      ${NA.scenes.store(b.industry, Math.max(0.1, Math.min(1, level)), t.i)}
      <div class="mini-kpis">
        <div><span>この${esc(I.siteWord)}の稼ぎ</span><b class="${contrib >= 0 ? 'pos' : 'neg'}">月${contrib >= 0 ? '+' : ''}${esc(fmt(contrib))}</b></div>
        <div><span>人通り</span><b>×${(site.lm || 1).toFixed(2)}</b></div>
        <div><span>${b.model === 'stock' ? '生徒' : '同地区の競合'}</span><b>${b.model === 'stock' ? R(site.students) + '人' : rivals + '店'}</b></div>
        <div><span>開業</span><b>${2000 + Math.floor((site.opened + 3) / 12)}年</b></div>
      </div>
      <p class="sub" style="font-size:12px;margin:6px 0 10px">「稼ぎ」は、この${esc(I.siteWord)}を閉めたら会社の月の利益がいくら変わるかの目安。同じ地区の競合が多いほど客は減る。</p>
      <div class="row">${btn(inspected ? '視察済み' : `視察する（${E.inspectCost(b)}pt）`, 'do', { fn: 'inspect', p1: b.id }, { cls: 'small', disabled: inspected || pts - s.monthly.inspectUsed < E.inspectCost(b) })}${btn('事業の画面へ', 'selBiz', { id: b.id }, { cls: 'small' })}${b.sites.length > 1 ? btn('閉める', 'closeSite', { id: b.id, i: o.i }, { cls: 'small ghost' }) : ''}</div>
      ${mgrBlock(s, b, false)}
      ${b.model !== 'rent' ? shareBlock(s, b.industry, site.loc) : ''}`;
  }
  function sheetRival(s, t, o) {
    const r = o.r; const ch = E.rivalChain(r.chain); const I = NA.INDUSTRIES[ch.industry];
    const here = s.city.rivals.filter(x => x.chain === r.chain && x.loc === r.loc).length; const all = s.city.rivals.filter(x => x.chain === r.chain).length;
    return `<div class="sheethead"><span class="badge" style="background:${ch.color}">${esc(ch.mark)}</span><div><h2>${esc(ch.name)}</h2><small class="sub">競合・${esc(I.name)}／${esc(addr(t))}</small></div></div>
      ${NA.scenes.store(ch.industry, 0.6, t.i)}
      <p style="margin:8px 0">${esc(NA.CITY.DISTRICTS[r.loc].name)}に${here}店、灯浦市全体で${all}店を構えるチェーン。${r.opened > 0 ? `${2000 + Math.floor((r.opened + 3) / 12)}年に開業した店。` : '昔からある店。'}</p>
      <p class="sub" style="font-size:13px">同じ地区の同業の競合が1店増えるごとに、あなたの店の客は約${Math.round(NA.CITY.COMPETITION * 100)}%減る。こちらの店が多い地区では、競合のほうが先に店を閉めやすい。</p>
      <p class="sub" style="font-size:12px">人脈の「ヘッドハンター」に頼むと、競合の店長を引き抜いて店をひとつ閉めさせられる。</p>
      ${shareBlock(s, ch.industry, r.loc)}`;
  }
  function sheetFree(s, t) {
    const D = NA.CITY.DISTRICTS[t.d];
    const farm = (E.cityOf(s).farmLots || []).includes(t.i);
    const fits = I => !I.single && (I.id === 'agri' ? farm : t.store);
    const opts = s.businesses.filter(b => fits(NA.INDUSTRIES[b.industry])).map(b => {
      const I = NA.INDUSTRIES[b.industry]; const cost = E.siteOpenCost(s, b, t.d, t.i); const est = E.estimateNewSite(s, b, t.d, t.i);
      const verb = b.model === 'rent' ? 'このビルを買う' : b.model === 'rooms' ? 'ホテルを建てる' : `${I.short}を出す`;
      return `<button class="btn opt" data-a="do" data-fn="openSite" data-p1="${b.id}" data-p2="${t.d}" data-p3="${t.i}" ${s.company.cash < cost ? 'disabled' : ''}>${badge(I)}<span class="grow"><b>${esc(verb)}</b><small>${esc(b.name)}・同地区に今${b.sites.filter(x => x.loc === t.d).length}${esc(I.siteWord)}</small></span><span class="r"><span class="num">${esc(fmt(cost))}</span><small class="${est >= 0 ? 'pos' : 'neg'}">見込み 月${est >= 0 ? '+' : ''}${esc(fmt(est))}</small></span></button>`;
    }).join('');
    const news = Object.values(NA.INDUSTRIES).filter(I => !s.businesses.some(b => b.industry === I.id) && fits(I)).map(I => {
      const chk = E.entryCheck(s, I.id); const cost = E.entryCost(s, I.id, 'scratch', t.d);
      return `<button class="btn opt" data-a="do" data-fn="enterIndustry" data-p1="${I.id}" data-p2="scratch" data-p3="${t.d}" data-p4="${t.i}" ${!chk.ok || s.company.cash < cost ? 'disabled' : ''}>${badge(I)}<span class="grow"><b>${esc(I.name)}に新しく参入</b><small>${chk.ok ? 'ゼロから始める' : esc(chk.why)}</small></span><span class="r"><span class="num">${esc(fmt(cost))}</span></span></button>`;
    }).join('');
    return `<div class="sheethead"><span class="badge" style="background:${D.color}">空</span><div><h2>${t.kind === 'field' ? '空いている畑' : '空き物件'}</h2><small class="sub">${esc(addr(t))}${t.b ? `・${esc(TYPE_NAME[t.b.type])}${t.b.floors > 1 ? `（${t.b.floors}階建て）` : ''}` : ''}</small></div></div>
      <div class="mini-kpis"><div><span>人通り</span><b>×${t.lm.toFixed(2)}</b></div><div><span>地区</span><b>${esc(D.label)}</b></div><div><span>家賃の目安</span><b>×${(C.LOCATIONS[t.d].rent * t.lm).toFixed(2)}</b></div></div>
      <p class="sub" style="font-size:12px;margin:6px 0 10px">${esc(D.desc)} 人通りが多い物件ほど客は増えるが、家賃と出店費も上がる。</p>
      <h3 style="margin:8px 0 6px">ここに出す</h3><div class="stack">${opts || `<p class="sub">${t.kind === 'field' ? '畑は農業・食品の事業だけが使える。' : 'ここに出せる事業がない。'}</p>`}</div>
      ${news ? `<h3 style="margin:14px 0 6px">新しい業界をここで始める</h3><div class="stack">${news}</div>` : ''}`;
  }
  function sheetLandmark(s, L) {
    const D = L.donate && NA.DONATIONS.find(x => x.id === L.donate);
    return `<div class="sheethead"><span class="badge" style="background:#23395b">名</span><div><h2>${esc(L.name)}</h2><small class="sub">${esc(NA.CITY.DISTRICTS[NA.citygen.districtOf(L.x, L.y)].name)}の名所</small></div></div>
      <p style="margin:10px 0">${esc(L.desc)}</p>
      ${D ? `<div class="panel tight"><b>${esc(D.org || D.name)}</b><p class="sub" style="font-size:13px;margin:4px 0 8px">${esc(D.desc || '')}</p>${btn('寄付の画面へ', 'nav', { v: 'donate' }, { cls: 'small' })}</div>` : ''}
      ${(() => { const has = ty => s.honors.find(h => h.type === ty); const lines = [];
        if (L.id === 'park' && has('statue')) lines.push(`<b>${esc(s.player.sei)}家の銅像</b>：${esc(has('statue').text)}`);
        if (L.id === 'univ') { for (const h of s.honors.filter(h => h.type === 'building')) lines.push(`<b>${esc(h.name)}</b>`); if (has('doctor')) lines.push('名誉博士の肖像が講堂に飾られている'); }
        if (L.id === 'museum' && has('museum')) lines.push(`<b>${esc(has('museum').name)}</b>の展示室がある`);
        if (L.id === 'cityhall' && s.flags.mayor) lines.push(`<b>市長室</b>：${esc(s.player.sei)} ${esc(s.player.mei)}市長`);
        return lines.length ? `<div class="panel tight honorbox">🏅 ${lines.join('<br>')}</div>` : ''; })()}
      ${L.id === 'station' ? '<p class="sub" style="font-size:13px">駅前の店は通勤客と学生でにぎわう。駅に近い物件ほど人通りが多い。</p>' : ''}
      ${L.id === 'stadium' ? (() => { const tm = s.businesses.find(b => b.industry === 'sports'); return tm ? `<div class="panel tight"><b>${esc(tm.name)}の本拠地</b><p class="sub" style="font-size:13px;margin:4px 0 8px">チームの強さ ${R(tm.quality)}${tm.seasons.length ? `・昨季 ${tm.seasons[tm.seasons.length - 1].rank === 1 ? '優勝' : tm.seasons[tm.seasons.length - 1].rank + '位'}` : ''}</p>${btn('球団の画面へ', 'selBiz', { id: tm.id }, { cls: 'small' })}</div>` : '<p class="sub" style="font-size:13px">プロ野球の球団を持てば、ここが本拠地になる（新規事業の「スポーツチーム」）。</p>'; })() : ''}`;
  }
  function sheetHome(s, t) {
    const h = E.homeById(s.personal.homeId);
    return `<div class="sheethead"><span class="badge" style="background:#c9a227">家</span><div><h2>わが家：${esc(h.name)}</h2><small class="sub">${esc(addr(t))}</small></div></div>
      <p style="margin:10px 0">${esc(h.desc)}</p>${btn('暮らしの画面へ', 'nav', { v: 'life' }, { cls: 'small' })} ${btn('住まいを探す', 'shopGo', { tab: 'home' }, { cls: 'small' })}`;
  }
  function sheetOther(s, t) {
    const name = { road: '道路', rail: '灯浦線の線路', water: '灯浦湾', park: t.plaza ? '広場' : '緑地', field: '畑', lot: t.b ? TYPE_NAME[t.b.type] : '空き地' }[t.kind] || '';
    const note = t.kind === 'water' ? '湾の向こうに漁船の灯りが見える。' : t.kind === 'lot' && t.b && t.b.type === 'house' ? '住宅地。ここには店を出せない。' : 'ここには店を出せない。';
    return `<div class="sheethead"><span class="badge" style="background:#6c757d">・</span><div><h2>${esc(name)}</h2><small class="sub">${t.kind === 'water' ? '' : esc(addr(t))}</small></div></div><p class="sub">${note}</p>${t.kind !== 'water' ? districtInfo(s, t.d) : ''}`;
  }
  function sheetOverview(s) {
    const inds = [...new Set(s.businesses.map(b => b.industry))].filter(x => NA.CITY.RIVALS.some(r => r.industry === x) && x !== 'realestate');
    const ind = inds.includes(U.shareInd) ? U.shareInd : inds[0];
    const mine = s.businesses.reduce((a, b) => a + b.sites.length, 0);
    return `<div class="sheethead"><span class="badge" style="background:#23395b">灯</span><div><h2>灯浦市</h2><small class="sub">${dateStr(s)}・自社${mine}拠点／競合${s.city.rivals.length}店</small></div></div>
      <p class="sub" style="font-size:13px;margin:8px 0">建物をタップすると、空き物件なら出店、自分の店なら中のようす、競合なら相手の情報が見られる。ドラッグで移動、ホイールかピンチで拡大。</p>
      <div class="stack" style="gap:6px">${Object.keys(NA.CITY.DISTRICTS).map(d => districtInfo(s, d)).join('')}</div>
      ${ind ? `${inds.length > 1 ? `<div style="margin-top:12px">${seg(inds.map(i => [i, NA.INDUSTRIES[i].short]), ind, 'shareInd')}</div>` : ''}${shareBlock(s, ind, null)}` : ''}`;
  }
  function citySheet(s) {
    const sel = U.citySel; if (!sel) return sheetOverview(s);
    if (sel.lid) { const L = NA.citygen.build(s.city.seed).landmarks.find(l => l.id === sel.lid); return sheetLandmark(s, L); }
    const t = E.cityOf(s).tiles[sel.tile]; if (!t) return sheetOverview(s);
    const occ = E.occupancy(s)[t.i];
    if (occ && occ.kind === 'own') return sheetOwn(s, t, occ);
    if (occ && occ.kind === 'rival') return sheetRival(s, t, occ);
    if (occ && occ.kind === 'home') return sheetHome(s, t);
    if (occ && occ.kind === 'foundation') { const f = s.foundation; return `<div class="sheethead"><span class="badge" style="background:#5a3e8a">団</span><div><h2>${esc(f.name)}</h2><small class="sub">${esc(addr(t))}・${esc(NA.FOUNDATION.THEMES[f.theme].name)}</small></div></div><p style="margin:10px 0">基金 ${esc(fmt(f.endow))}。これまでに ${esc(fmt(f.granted))} を助成してきた。</p>${btn('寄付・財団の画面へ', 'nav', { v: 'donate' }, { cls: 'small' })}`; }
    if (t.lid) { const L = NA.citygen.build(s.city.seed).landmarks.find(l => l.id === t.lid); if (L) return sheetLandmark(s, L); }
    if ((t.kind === 'lot' && t.store) || (E.cityOf(s).farmLots || []).includes(t.i)) return sheetFree(s, t);
    return sheetOther(s, t);
  }
  function cityView() {
    const s = U.s; const ly = U.mapLayer || 'normal';
    return `${banners(s)}<div class="cityview">
      <div class="mapwrap"><div id="cityhost" class="cityhost">
        <div class="maphud tl">${seg([['normal', '標準'], ['district', '地区'], ['traffic', '人通り']], ly, 'mapLayer')}</div>
        <div class="maphud tr"><button class="mapbtn" data-a="mapZoom" data-f="1.35" aria-label="拡大">＋</button><button class="mapbtn" data-a="mapZoom" data-f="0.74" aria-label="縮小">－</button></div>
        <div class="maphud bl">${btn('自分の店へ', 'mapMine', {}, { cls: 'small' })}${U.citySel ? btn('選択をはずす', 'mapClear', {}, { cls: 'small ghost' }) : ''}</div>
        ${ly === 'traffic' ? '<div class="maphud br legend"><span>人通り</span><i class="grad"></i><small>少ない ← → 多い</small></div>' : ly === 'district' ? `<div class="maphud br legend">${Object.values(NA.CITY.DISTRICTS).map(D => `<span><i class="dot" style="background:${D.color}"></i>${esc(D.name)}</span>`).join('')}</div>` : ''}
      </div></div>
      <aside class="sheet panel">${citySheet(s)}</aside>
    </div>`;
  }

  // ---------------- 事業 ----------------
  function custLabel(b) {
    const l = b.last; if (!l) return ['客', '―'];
    if (b.model === 'flow') return ['月の客数', `${R(l.customers).toLocaleString()}人`];
    if (b.model === 'stock') return ['生徒数', `${R(l.customers)}人`];
    if (b.model === 'rent') return ['入居率', `${R(l.customers / b.sites.length * 100)}%`];
    if (b.model === 'project') return ['発売中のタイトル', `${(b.titles || []).length}本`];
    if (b.model === 'talent') return ['所属タレント', `${(b.roster || []).length}人`];
    if (b.model === 'team') return ['今月の観客', `${R(l.customers).toLocaleString()}人`];
    if (b.industry === 'media') return ['読者・視聴者', `${R(l.customers).toLocaleString()}人`];
    if (b.industry === 'agri') return ['出荷', `${R(l.customers).toLocaleString()}ケース`];
    const rooms = b.sites.reduce((a, x) => a + NA.INDUSTRIES.hotel.rooms[x.loc], 0);
    return ['稼働率', `${R(l.customers / (rooms * 30) * 100)}%`];
  }

  const TIER = { mega: ['社会現象', 'gold'], hit: ['ヒット', 'pos'], ok: ['そこそこ', ''], flop: ['大コケ', 'neg'] };
  function potStars(t, eye) { const n = Math.max(1, Math.min(5, Math.round(t.pot / 20))); const known = eye >= 50 || t.fame > 30; return known ? '★'.repeat(n) + '☆'.repeat(5 - n) : '？'; }
  function modelPanel(s, b) {
    const I = NA.INDUSTRIES[b.industry];
    if (b.model === 'project') {
      const titles = (b.titles || []).slice().reverse();
      return `<div class="panel" style="margin-top:14px"><h3>開発中のゲーム</h3>
        ${b.sites.map((st, i) => st.proj ? `<div class="statline"><span style="width:auto;min-width:9em">第${i + 1}スタジオ『${esc(st.proj.name)}』</span>${bar(st.proj.prog / st.proj.dur * 100, 'var(--brand)')}<span class="v" style="width:6em">あと${Math.max(1, Math.ceil(st.proj.dur - st.proj.prog))}か月</span></div>` : '').join('')}
        <p class="sub" style="font-size:12px;margin:6px 0 0">ヒットするかは、品質・知名度・あなたの商才・価格帯（安いほど当たりやすい）と運で決まる。${b.bigBet ? '<b class="gold">次の発売は「大型タイトル」扱い</b>' : ''}</p>
        <h3 style="margin-top:12px">発売したタイトル</h3>
        ${titles.length ? `<div class="scroll"><table><thead><tr><th>タイトル</th><th>結果</th><th>発売</th><th>今月の売上</th></tr></thead><tbody>${titles.slice(0, 12).map(x => `<tr><td>${esc(x.name)}</td><td class="${TIER[x.tier][1]}">${TIER[x.tier][0]}</td><td>${s.turn - x.turn}か月前</td><td>${esc(fmt(x.base * Math.pow(I.tailDecay, s.turn - x.turn)))}</td></tr>`).join('')}</tbody></table></div>` : '<p class="sub">まだ一本も出していない。</p>'}</div>`;
    }
    if (b.model === 'talent') {
      const cap = b.sites.length * I.rosterPerSite;
      return `<div class="panel" style="margin-top:14px"><h3>所属タレント（${b.roster.length}/${cap}人）</h3>
        ${b.roster.length ? `<div class="scroll"><table><thead><tr><th>名前</th><th>分野</th><th>年齢</th><th>人気</th><th>伸びしろ</th><th>月の稼ぎ</th></tr></thead><tbody>${b.roster.slice().sort((a, c) => c.fame - a.fame).map(x => `<tr><td>${esc(x.name)}</td><td>${esc(x.type)}</td><td>${Math.floor(x.age)}</td><td style="min-width:110px">${bar(x.fame, 'var(--accent)')}</td><td class="gold">${potStars(x, s.player.stats.eye)}</td><td>${esc(fmt(x.fame * x.fame * I.feePerFame * I.unitPrice[b.price]))}</td></tr>`).join('')}</tbody></table></div>` : '<p class="sub">所属タレントがいない。「オーディションを開く」で新人を迎えよう。</p>'}
        <p class="sub" style="font-size:12px;margin:6px 0 0">人気は、品質（マネジメント）と知名度が高いほど伸びしろに近づく。伸びしろは目利き50以上か、人気が出てくると見えるようになる。</p></div>`;
    }
    if (b.model === 'team') {
      const last = b.seasons.slice(-8).reverse();
      return `<div class="panel" style="margin-top:14px"><h3>チーム</h3>
        <div class="statline"><span>チームの強さ</span>${bar(b.quality)}<span class="v">${R(b.quality)}</span></div>
        <p class="sub" style="font-size:12px;margin:4px 0 8px">シーズンは4〜10月。10月末に順位が決まる。観客は強さ・庶民の評判・知名度で増える。持っているだけで庶民の評判が少しずつ上がる。</p>
        ${last.length ? `<div class="row">${last.map(x => `<span class="tag ${x.rank === 1 ? 'gold' : ''}">${x.year}年 ${x.rank === 1 ? '優勝' : x.rank + '位'}</span>`).join('')}</div>` : '<p class="sub">まだシーズンを終えていない。</p>'}</div>`;
    }
    return '';
  }

  function bizView() {
    const s = U.s;
    if (!s.businesses.length) return '<div class="panel locked"><h2>事業がありません</h2></div>';
    if (!U.bizId || !s.businesses.find(b => b.id === U.bizId)) U.bizId = s.businesses[0].id;
    const b = s.businesses.find(x => x.id === U.bizId); const I = NA.INDUSTRIES[b.industry];
    const l = b.last; const st = E.stageOf(b); const [cl, cv] = custLabel(b);
    const pts = E.inspectPoints(s); const icost = E.inspectCost(b); const inspected = s.monthly.inspected.includes(b.id);
    const sp = I.special; const spCost = R((sp.cost + sp.perSite * b.sites.length) * b.share / 10000) * 10000;
    const scale = E.costScale(b);
    const tierCost = (T) => R(T.perSite * Math.pow(b.sites.length, 0.8) * scale * b.share / 10000) * 10000;

    return `
    <div class="panel" style="margin-bottom:14px">
      <div class="row" style="margin-bottom:8px"><h3 style="margin:0">全事業の比較</h3><div class="grow"></div>
        <span class="sub" style="font-size:13px">まとめて：給与</span>${seg([['low', '低め'], ['mid', '相場'], ['high', '高め']], null, 'bulkWage')}
        <span class="sub" style="font-size:13px">価格</span>${seg([['low', '低'], ['mid', '中'], ['high', '高']], null, 'bulkPrice')}</div>
      <div class="scroll"><table><thead><tr><th>事業</th><th>拠点</th><th>品質</th><th>知名度</th><th>士気</th><th>価格</th><th>給与</th><th>売上</th><th>利益</th></tr></thead><tbody>
      ${s.businesses.map(x => `<tr data-a="selBiz" data-id="${x.id}" style="cursor:pointer;${x.id === b.id ? 'background:color-mix(in srgb,var(--brand) 8%,transparent)' : ''}"><td>${esc(x.name)}</td><td>${x.sites.length}</td><td>${R(x.quality)}</td><td>${R(x.awareness)}</td><td>${R(x.morale)}</td><td>${PRICE[x.price]}</td><td>${WAGE[x.wage]}</td><td>${x.last ? esc(fmt(x.last.rev * x.share)) : '―'}</td><td class="${x.last && x.last.profit < 0 ? 'neg' : ''}">${x.last ? esc(fmt(x.last.profit * x.share)) : '―'}</td></tr>`).join('')}
      </tbody></table></div>
    </div>

    <div class="bizhead">${badge(I)}<div><h2>${esc(b.name)}</h2><span class="tag">${esc(I.name)}</span> <span class="tag gold">${esc(st.label)}</span> ${b.share < 1 ? '<span class="tag">共同経営（持ち分50%）</span>' : ''}</div></div>
    <div class="kpis">
      <div class="kpi"><span>先月の売上</span><b>${l ? esc(fmt(l.rev * b.share)) : '―'}</b></div>
      <div class="kpi"><span>先月の利益</span><b class="${l && l.profit < 0 ? 'neg' : 'pos'}">${l ? esc(fmt(l.profit * b.share)) : '―'}</b></div>
      <div class="kpi"><span>${cl}</span><b>${cv}</b></div>
      <div class="kpi"><span>拠点</span><b>${b.sites.length}${I.siteWord}</b></div>
    </div>
    <div class="grid2">
      <div class="panel"><h3>状態</h3>
        <div class="statline"><span>品質</span>${bar(b.quality)}<span class="v">${R(b.quality)}</span></div>
        <div class="statline"><span>知名度</span>${bar(b.awareness, 'var(--gold)')}<span class="v">${R(b.awareness)}</span></div>
        <div class="statline"><span>士気</span>${bar(b.morale, b.morale < 40 ? 'var(--neg)' : 'var(--pos)')}<span class="v">${R(b.morale)}</span></div>
        <p class="sub" style="font-size:13px;margin:10px 0 0">品質は視察しない月に少しずつ下がる（拠点が多いほど早い）。士気は給与水準とあなたの人望で決まる。</p>
        ${mgrBlock(s, b, true)}
      </div>
      <div class="panel"><h3>先月の損益</h3>
        ${l ? `<dl class="kv"><dt>売上</dt><dd>${esc(fmt(l.rev * b.share))}</dd><dt>原価</dt><dd>-${esc(fmt(l.cogs * b.share))}</dd><dt>人件費</dt><dd>-${esc(fmt(l.labor * b.share))}</dd><dt>家賃</dt><dd>-${esc(fmt(l.rent * b.share))}</dd><dt>その他の経費</dt><dd>-${esc(fmt(l.other * b.share))}</dd><dt><b>利益</b></dt><dd><b class="${l.profit < 0 ? 'neg' : 'pos'}">${esc(fmt(l.profit * b.share))}</b></dd></dl>
        <p class="sub" style="font-size:12px;margin:8px 0 0">従業員 約${R(b.sites.length * (I.staffPerSite || 1) + (b.model === 'rooms' ? b.sites.reduce((a, x) => a + I.rooms[x.loc] * I.staffPerRoom, 0) : 0))}人・給与水準 ${WAGE[b.wage]}${b.share < 1 ? '・表示は自社の持ち分' : ''}</p>` : '<p class="sub">月末に集計されます。</p>'}
      </div>
    </div>

    <h3 style="margin:18px 0 10px">今月の判断</h3>
    <div class="actions">
      <div class="panel tight"><b>視察する</b><p class="sub" style="font-size:13px;margin:4px 0 8px">直接テコ入れ。月末に品質と士気が上がる。ポイント${icost}使用（残り${pts - s.monthly.inspectUsed}）</p>${btn(inspected ? '視察済み' : '視察する', 'do', { fn: 'inspect', p1: b.id }, { disabled: inspected || pts - s.monthly.inspectUsed < icost })}</div>
      <div class="panel tight"><b>価格帯</b><p class="sub" style="font-size:13px;margin:4px 0 8px">安いと客が増え、高いと客単価が上がる。高級路線は品質と富裕層の評判しだい。</p>${seg([['low', '低'], ['mid', '中'], ['high', '高']], b.price, 'setPrice', { id: b.id })}</div>
      <div class="panel tight"><b>給与水準</b><p class="sub" style="font-size:13px;margin:4px 0 8px">高いほど士気が上がる。低いまま寄付すると「偽善」と叩かれやすい。</p>${seg([['low', '低め'], ['mid', '相場'], ['high', '高め']], b.wage, 'setWage', { id: b.id })}</div>
      <div class="panel tight"><b>品質に投資</b><p class="sub" style="font-size:13px;margin:4px 0 8px">月1回。品質が高いほど上がりにくい。</p><div class="row">${C.QUALITY_INVEST.map((T, i) => btn(T.label, 'do', { fn: 'investQuality', p1: b.id, p2: i }, { cls: 'small', cost: fmt(tierCost(T)), disabled: s.monthly.actedBiz[b.id + 'q'] })).join('')}</div></div>
      <div class="panel tight"><b>広告を出す</b><p class="sub" style="font-size:13px;margin:4px 0 8px">月1回。知名度が上がる。</p><div class="row">${C.AD_SPEND.map((T, i) => btn(T.label, 'do', { fn: 'advertise', p1: b.id, p2: i }, { cls: 'small', cost: fmt(tierCost(T)), disabled: s.monthly.actedBiz[b.id + 'a'] })).join('')}</div></div>
      <div class="panel tight"><b>${esc(sp.name)}</b><p class="sub" style="font-size:13px;margin:4px 0 8px">${esc(sp.desc)}</p>${btn(b.specialReadyAt > s.turn ? `あと${b.specialReadyAt - s.turn}か月` : '実行する', 'do', { fn: 'special', p1: b.id }, { cost: fmt(spCost), disabled: b.specialReadyAt > s.turn })}</div>
    </div>

    ${modelPanel(s, b)}
    ${I.single ? `<div class="panel" style="margin-top:14px"><h3>本拠地</h3><p class="sub" style="margin:0">みどり野球場。球団はひとつしか持てない。給与水準＝選手の年俸総額（低め${esc(fmt(I.payroll.low))}／相場${esc(fmt(I.payroll.mid))}／高め${esc(fmt(I.payroll.high))}・月割り）で、高いほどチームが強くなる。「品質に投資」は選手の補強。</p></div>` : `<div class="panel" style="margin-top:14px"><h3>${esc(I.siteWord)}を増やす</h3>
      <p class="sub" style="font-size:13px;margin:-4px 0 10px">下のボタンはその地区の空き物件を自動で選ぶ。物件を自分で選ぶなら「街」の画面で建物をタップ。見込みは「今の品質・知名度のまま1${esc(I.siteWord)}増やしたら、月の利益がいくら変わるか」。同じ立地に出すほど客を食い合う。${b.model === 'rent' ? '自社ビル1棟につき同じ立地の自社店舗3軒まで家賃が75%安くなる。' : ''}</p>
      <div class="locopt">${(I.onlyLoc ? [I.onlyLoc] : LOCS).map(loc => {
        const L = C.LOCATIONS[loc]; const cost = E.siteOpenCost(s, b, loc); const est = E.estimateNewSite(s, b, loc);
        const n = b.sites.filter(x => x.loc === loc).length;
        const extra = b.model === 'rooms' ? `${I.hotelLabel[loc]}・${I.rooms[loc]}室` : b.model === 'rent' ? `利回り ${(I.grossYield[loc] * 1200).toFixed(1)}%` : b.model === 'project' ? `開発${I.devs}人・発売まで約${I.devMonths}か月` : b.model === 'talent' ? `タレント枠+${I.rosterPerSite}` : `家賃 月${fmt(I.rentBase * L.rent * (1.08 - s.player.stats.negotiation / 400))}`;
        return `<button class="btn" data-a="do" data-fn="openSite" data-p1="${b.id}" data-p2="${loc}" ${s.company.cash < cost ? 'disabled' : ''}><b>${L.name}</b>（${esc(L.area)}）<br><span class="num">${esc(fmt(cost))}</span><br><small>${esc(extra)}・今${n}${esc(I.siteWord)}</small><br><small class="${est >= 0 ? 'pos' : 'neg'}">見込み 月${est >= 0 ? '+' : ''}${esc(fmt(est))}</small></button>`;
      }).join('')}</div>
      <h3 style="margin-top:14px">今ある${esc(I.siteWord)}</h3>
      <div class="sitelist">${b.sites.map((st, i) => `<span class="site">${st.lot != null ? `<button data-a="mapGo" data-tile="${st.lot}" title="地図で見る" aria-label="地図で見る" style="width:auto;padding:0 4px">📍</button>` : ''}${C.LOCATIONS[st.loc].name}${st.small ? `（${esc(I.firstSiteWord)}）` : ''}${st.own ? ' <span class="gold">自社ビル</span>' : ''}${b.model === 'stock' ? ` ${R(st.students)}人` : ''}${b.sites.length > 1 ? `<button data-a="closeSite" data-id="${b.id}" data-i="${i}" title="閉める" aria-label="閉める">×</button>` : ''}</span>`).join('')}</div>
    </div>`}

    <div class="panel" style="margin-top:14px"><h3>事業そのものを動かす</h3><div class="row">
      ${btn(`売却する<span class="cost">およそ${esc(fmt(E.bizValue(s, b) * 0.9))}</span>`, 'confirmSell', { id: b.id }, { disabled: s.businesses.length <= 1 })}
      ${b.share < 1 ? btn(`共同経営者の持ち分を買い取る<span class="cost">${esc(fmt(E.bizValue(s, b) * 1.2))}</span>`, 'do', { fn: 'buyoutPartner', p1: b.id }) : ''}
    </div></div>`;
  }

  // ---------------- 新規事業 ----------------
  function newView() {
    const s = U.s;
    const list = Object.values(NA.INDUSTRIES);
    return `<h2 style="margin-bottom:6px">新しい業界へ</h2><p class="sub" style="margin-top:0">資金と評判がそろえば、別の業界に手を広げられる。組み合わせ次第で家賃が浮いたり、上客がついたりする。</p>
    ${synergyPanel(s)}
    <div class="cards">${list.map(I => {
      const owned = s.businesses.find(b => b.industry === I.id);
      if (owned) return `<div class="panel item owned"><h3>${badge(I)} ${esc(I.name)}</h3><p class="sub" style="margin:0">参入済み：「${esc(owned.name)}」</p></div>`;
      const chk = E.entryCheck(s, I.id);
      const loc = I.onlyLoc || U.entryLoc[I.id] || (I.model === 'rooms' ? 'suburb' : 'residential');
      const costs = ['scratch', 'acquire', 'joint'].map(m => [m, E.entryCost(s, I.id, m, loc)]);
      return `<div class="panel item"><h3>${badge(I)} ${esc(I.name)}<span class="tag">${esc(I.feel)}</span></h3>
        <p style="margin:0;font-size:14px">${esc(I.pitch)}</p>
        <p style="margin:0;font-size:13px" class="${chk.ok ? 'pos' : 'neg'}">${chk.ok ? '✓ 参入条件を満たしている' : '✗ ' + esc(chk.why)}</p>
        <small class="sub">条件：${esc(I.entry.text)}</small>
        ${I.single ? '<small class="sub">本拠地はみどり野球場</small>' : I.onlyLoc ? `<small class="sub">場所：${esc(C.LOCATIONS[I.onlyLoc].name)}（${esc(C.LOCATIONS[I.onlyLoc].area)}）のみ</small>` : `<div><small class="sub">最初の場所</small><br>${seg(LOCS.map(l => [l, C.LOCATIONS[l].name]), loc, 'entryLoc', { ind: I.id })}</div>`}
        ${costs.map(([m, c]) => btn(`${NA.ENTRY_METHODS[m].name}<span class="cost">${esc(fmt(c))}・${esc(NA.ENTRY_METHODS[m].desc)}</span>`, 'do', { fn: 'enterIndustry', p1: I.id, p2: m, p3: loc }, { disabled: !chk.ok || s.company.cash < c || (m === 'joint' && s.rep.industry < 20 && !s.flags.jointPass), cls: 'small' })).join('')}
        <small class="sub">共同経営は業界内の評判+20以上で組める${s.flags.jointPass ? '（会頭の紹介があるので今は組める）' : '（人脈の「商工会議所の会頭」に紹介を頼む手もある）'}</small>
      </div>`;
    }).join('')}</div>`;
  }

  // ---------------- 人材 ----------------
  const ST = NA.STAFF;
  const ambLabel = v => v >= 70 ? '野心家' : v >= 40 ? '向上心あり' : '欲がない';
  function skillBars(p, guess) {
    return Object.entries(ST.SKILLS).map(([k, l]) => {
      const v = p.skills[k];
      if (guess && k === 'ethics') { const lo = Math.max(0, Math.round((v - 18) / 5) * 5), hi = Math.min(100, lo + 35); return `<div class="statline sm"><span>${l}</span><div class="bar"><i style="left:${lo}%;width:${hi - lo}%;position:relative;opacity:.45;background:var(--sub)"></i></div><span class="v">${lo}〜${hi}</span></div>`; }
      return `<div class="statline sm"><span>${l}</span>${bar(v, k === 'ethics' && v < 40 ? 'var(--neg)' : 'var(--pos)')}<span class="v">${v}</span></div>`;
    }).join('');
  }
  function mgrBlock(s, b, compact) {
    const m = NA.s2.managerOf(s, b);
    if (!m) {
      const free = s.staff.filter(p => !p.assigned);
      return `<div class="mgr"><div class="row"><b>責任者</b><span class="tag">あなたが直接運営</span></div>
        <p class="sub" style="font-size:12px;margin:4px 0 8px">部下を責任者に置くと、視察しなくても品質を保ってくれる。任せる仕事を増やすほど、あなたの仕事量が減る。</p>
        ${free.length ? `<select class="assign-biz" data-biz="${b.id}"><option value="">部下を任命する…</option>${free.map(p => `<option value="${p.id}">${esc(p.sei)} ${esc(p.mei)}（${ST.TRAITS[p.trait].name}・経営${p.skills.manage}）</option>`).join('')}</select>` : btn('人材の画面で部下を探す', 'nav', { v: 'people' }, { cls: 'small' })}</div>`;
    }
    return `<div class="mgr on"><div class="mgrhead">${NA.scenes.face(m.face, m.female, 52, m.age)}<div class="grow"><b>${esc(m.sei)} ${esc(m.mei)}</b> <span class="tag">${ST.TRAITS[m.trait].name}</span><br><small class="sub">月給 ${esc(fmt(m.salary))}・忠誠 ${Math.round(m.loyalty)}</small></div>${btn('人材へ', 'nav', { v: 'people' }, { cls: 'small ghost' })}</div>
      ${compact ? '' : `<div class="skills">${skillBars(m)}</div>`}
      ${Object.entries(ST.DELEG).map(([k, D]) => `<button class="tog ${m.deleg[k] ? 'on' : 'off'}" data-a="do" data-fn="deleg" data-p1="${m.id}" data-p2="${k}" title="${esc(D.desc)}"><span class="sw"></span>${esc(D.name)}</button>`).join('')}</div>`;
  }
  function staffCard(s, p) {
    const b = s.businesses.find(x => x.id === p.assigned);
    return `<div class="panel person">
      <div class="mgrhead">${NA.scenes.face(p.face, p.female, 60, p.age)}<div class="grow"><b style="font-size:16px">${esc(p.sei)} ${esc(p.mei)}</b>（${Math.floor(p.age)}歳）<br><span class="tag" title="${esc(ST.TRAITS[p.trait].desc)}">${ST.TRAITS[p.trait].name}</span> <span class="tag">${ambLabel(p.ambition)}</span></div></div>
      <div class="skills">${skillBars(p)}<div class="statline sm"><span>忠誠</span>${bar(p.loyalty, p.loyalty < 35 ? 'var(--neg)' : 'var(--gold)')}<span class="v">${Math.round(p.loyalty)}</span></div></div>
      <div class="row" style="align-items:center"><span class="sub" style="font-size:13px">月給</span>${btn('−', 'do', { fn: 'raise', p1: p.id, p2: -1 }, { cls: 'small ghost' })}<b class="num">${esc(fmt(p.salary))}</b>${btn('＋', 'do', { fn: 'raise', p1: p.id, p2: 1 }, { cls: 'small ghost' })}<small class="sub">相場 ${esc(fmt(NA.s2.salaryOf(p)))}</small></div>
      <label style="font-size:13px">担当<select class="assign-sel" data-id="${p.id}"><option value="0" ${!b ? 'selected' : ''}>なし（待機）</option>${s.businesses.map(x => { const m = NA.s2.managerOf(s, x); return `<option value="${x.id}" ${p.assigned === x.id ? 'selected' : ''}>${esc(x.name)}${m && m !== p ? `（今は${esc(m.sei)}）` : ''}</option>`; }).join('')}</select></label>
      ${b ? Object.entries(ST.DELEG).map(([k, D]) => `<button class="tog ${p.deleg[k] ? 'on' : 'off'}" data-a="do" data-fn="deleg" data-p1="${p.id}" data-p2="${k}" title="${esc(D.desc)}"><span class="sw"></span>${esc(D.name)}</button>`).join('') : '<p class="sub" style="font-size:12px;margin:0">担当がないと、忠誠が少しずつ下がる。</p>'}
      <div class="row" style="justify-content:flex-end">${btn('辞めてもらう', 'confirmFire', { id: p.id }, { cls: 'small ghost' })}</div>
    </div>`;
  }
  function candCard(s, p) {
    const fee = p.salary * ST.HIRE_FEE_MONTHS; const guess = s.player.stats.eye < 60;
    return `<div class="panel person cand">
      <div class="mgrhead">${NA.scenes.face(p.face, p.female, 60, p.age)}<div class="grow"><b style="font-size:16px">${esc(p.sei)} ${esc(p.mei)}</b>（${Math.floor(p.age)}歳）<br><span class="tag" title="${esc(ST.TRAITS[p.trait].desc)}">${ST.TRAITS[p.trait].name}</span> <span class="tag">${ambLabel(p.ambition)}</span></div></div>
      <div class="skills">${skillBars(p, guess)}</div>
      ${btn(`採用する<span class="cost">月給${esc(fmt(p.salary))}・紹介料${esc(fmt(fee))}</span>`, 'do', { fn: 'hire', p1: p.id }, { cls: 'primary', disabled: s.company.cash < fee })}
    </div>`;
  }
  function peopleView() {
    const s = U.s; const w = E.workload(s); const cap = C.STRESS_CAPACITY_BASE + s.player.stats.vitality / 20;
    const next = Math.max(0, ST.MARKET_REFRESH - (s.turn - s.marketTurn));
    return `<h2 style="margin-bottom:6px">人材</h2>
      <p class="sub" style="margin-top:0">部下を事業の責任者に置くと、視察しなくても品質を保ってくれる。任せる仕事を増やすほどあなたは楽になるが、部下は性格どおりに経営する。</p>
      <div class="kpis">
        <div class="kpi"><span>部下</span><b>${s.staff.length}人</b></div>
        <div class="kpi"><span>月の給与の合計</span><b>${esc(fmt(NA.s2.staffPay(s)))}</b></div>
        <div class="kpi"><span>仕事量／こなせる量</span><b class="${w > cap ? 'neg' : ''}">${w.toFixed(1)} / ${cap.toFixed(1)}</b></div>
        <div class="kpi"><span>責任者のいない事業</span><b>${s.businesses.filter(b => !NA.s2.managerOf(s, b)).length}</b></div>
      </div>
      <div class="panel tight" style="margin:12px 0"><b>性格</b><div class="traits">${Object.values(ST.TRAITS).map(T => `<div><span class="tag">${T.name}</span> <small class="sub">${esc(T.desc)}</small></div>`).join('')}</div></div>
      <h3>部下</h3>
      ${s.staff.length ? `<div class="cards people">${s.staff.map(p => staffCard(s, p)).join('')}</div>` : '<p class="sub">まだ部下はいない。下の採用市場から雇おう。</p>'}
      <div class="row" style="margin:18px 0 8px;align-items:center"><h3 style="margin:0">採用市場</h3><small class="sub">あと${next}か月で顔ぶれが変わる${s.player.stats.eye < 60 ? '・目利き60未満だと倫理は推定でしか見えない' : ''}</small><div class="grow"></div>${btn('求人広告を出し直す', 'do', { fn: 'refreshMarket' }, { cls: 'small', cost: '50万円' })}</div>
      <div class="cards people">${s.market.map(p => candCard(s, p)).join('')}</div>`;
  }

  // ---------------- 人脈 ----------------
  function networkView() {
    const s = U.s; const unmet = NA.CONTACTS.length - s.contacts.length;
    return `<h2 style="margin-bottom:6px">人脈</h2>
      <p class="sub" style="margin-top:0">出会った人はカードになって手元に残る。頼みごとは好感度を使い、同じ人に頼みすぎると重くなる。贈り物やパーティーで関係を温めよう。</p>
      <div class="cards contacts">${s.contacts.map(c => {
        const d = NA.s2.contactDef(c.cid);
        return `<div class="panel contact">
          <div class="mgrhead"><span class="badge big" style="background:${d.color}">${esc(d.icon)}</span><div class="grow"><b style="font-size:16px">${esc(d.name)}</b><br><small class="sub">${esc(d.title)}</small></div></div>
          <p style="font-size:13px;margin:6px 0">${esc(d.desc)}</p>
          <div class="statline sm"><span>好感度</span>${bar(c.favor, c.favor < 30 ? 'var(--neg)' : 'var(--gold)')}<span class="v">${Math.round(c.favor)}</span></div>
          <div class="stack" style="gap:6px;margin-top:8px">${d.asks.map(a => {
            const cost = NA.s2.askCost(c, a); const cd = (c.cd[a.id] || 0) - s.turn; const reqNg = a.req && !a.req(s);
            return `<button class="btn opt" data-a="do" data-fn="ask" data-p1="${c.cid}" data-p2="${a.id}" ${cd > 0 || reqNg ? 'disabled' : ''}><span class="grow"><b>${esc(a.name)}</b><small>${esc(a.desc)}${reqNg && a.reqText ? `（条件：${esc(a.reqText)}）` : ''}</small></span><span class="r"><span class="${c.favor < cost ? 'neg' : ''}">好感度 ${cost}</span><small>${cd > 0 ? `あと${cd}か月` : `次まで${a.cooldown}か月`}</small></span></button>`;
          }).join('')}</div>
          <div class="row" style="margin-top:8px"><small class="sub">贈り物</small>${NA.NETWORK.GIFT.map(([price, gain, name], i) => btn(esc(name), 'do', { fn: 'gift', p1: c.cid, p2: i }, { cls: 'small ghost', cost: fmt(price), disabled: c.gifted === s.turn || s.personal.cash < price })).join('')}</div>
        </div>`;
      }).join('')}</div>
      ${clubsPanel(s)}
      ${unmet ? `<div class="panel tight" style="margin-top:14px"><b>まだ出会っていない人：${unmet}人</b><p class="sub" style="font-size:13px;margin:4px 0 0">邸宅でのパーティー（招いた客層の人と出会える）、100万円以上の寄付、町の出来事を通じて出会える。会社が大きくなるほど、大物から声がかかる。</p></div>` : ''}`;
  }

  // ---------------- シナジー ----------------
  function synergyPanel(s) {
    const list = NA.s2.activeSynergies(s);
    return `<div class="panel" style="margin-bottom:14px"><h3>業界の組み合わせ（シナジー）</h3>
      <div class="syn">${list.map(x => `<div class="${x.on ? 'on' : ''}"><span class="mark">${x.on ? '✓' : '・'}</span><div><b>${esc(x.name)}</b> <small class="sub">${x.need.map(n => esc(NA.INDUSTRIES[n].short)).join('＋')}</small><br><small>${esc(x.desc)}</small>${x.on ? '' : `<br><small class="sub">足りない：${x.missing.map(n => esc(NA.INDUSTRIES[n].name)).join('・')}</small>`}</div></div>`).join('')}</div></div>`;
  }

  // ---------------- 暮らし ----------------
  function lifeView() {
    const s = U.s; const P = s.personal; const pl = s.player;
    const h = E.homeById(P.homeId); const v = E.vehicleById(P.vehicleId); const g = E.homeGrade(s);
    const cost = E.monthlyPersonalCost(s); const net = P.salary - E.incomeTax(P.salary);
    const w = E.workload(s); const cap = C.STRESS_CAPACITY_BASE + pl.stats.vitality / 20;
    const isMansion = !!h.party;
    return `<div class="life life-grade-${g}">
      <div class="scene">${NA.scenes.main(s)}<div class="caption"><h2>${esc(h.name)}</h2><p>${esc(h.place)}・${esc(v.name)}</p></div></div>
      <p style="margin:10px 2px 16px" class="sub">${esc(h.desc)}</p>
      <div class="grid2">
        <div class="panel"><h3>${esc(pl.sei)} ${esc(pl.mei)}（${Math.floor(pl.age)}歳）</h3>
          ${E.STAT_KEYS.map(k => `<div class="statline"><span>${E.STAT_NAMES[k]}</span>${bar(pl.stats[k])}<span class="v">${R(pl.stats[k])}</span></div>`).join('')}
          <hr style="border:0;border-top:1px solid var(--line);margin:12px 0">
          <div class="statline"><span>健康</span>${bar(pl.health, pl.health < 35 ? 'var(--neg)' : 'var(--pos)')}<span class="v">${R(pl.health)}</span></div>
          <div class="statline"><span>幸福度</span>${bar(pl.happy, 'var(--gold)')}<span class="v">${R(pl.happy)}</span></div>
          <div class="statline"><span>ストレス</span>${bar(pl.stress, pl.stress > 65 ? 'var(--neg)' : 'var(--warn)')}<span class="v">${R(pl.stress)}</span></div>
          <p class="sub" style="font-size:13px;margin:8px 0 0">仕事量 ${w.toFixed(1)} ／ こなせる量 ${cap.toFixed(1)}。書斎があると能力値が伸びやすい。</p>
        </div>
        <div class="panel"><h3>暮らしのお金</h3>
          <dl class="kv"><dt>役員報酬（手取り）</dt><dd>${esc(fmt(net))}</dd><dt>住まい（家賃・維持費）</dt><dd>-${esc(fmt(h.rent + h.upkeep + P.villas.reduce((a, x) => a + E.homeById(x).upkeep, 0)))}</dd><dt>乗り物・内装の維持</dt><dd>-${esc(fmt(v.upkeep + P.interiors.reduce((a, x) => a + E.interiorById(x).upkeep, 0)))}</dd><dt>生活費</dt><dd>-${esc(fmt(C.LIVING_BASE * (1 + (g - 1) * C.LIVING_PER_HOME_GRADE)))}</dd><dt><b>毎月の差し引き</b></dt><dd><b class="${net - cost >= 0 ? 'pos' : 'neg'}">${esc(fmt(net - cost))}</b></dd></dl>
          <p style="margin:12px 0 6px"><b>役員報酬</b> <small class="sub">会社から毎月受け取る額。多いほど暮らしは楽だが会社の体力が減る。</small></p>
          <select id="salary-sel">${C.SALARY_OPTIONS.map(x => `<option value="${x}" ${x === P.salary ? 'selected' : ''}>月 ${esc(fmt(x))}</option>`).join('')}</select>
          <div class="row" style="margin-top:12px">${btn('住まいを探す', 'shopGo', { tab: 'home' }, { cls: 'small' })}${btn('乗り物を見る', 'shopGo', { tab: 'vehicle' }, { cls: 'small' })}${btn('内装を足す', 'shopGo', { tab: 'interior' }, { cls: 'small' })}</div>
        </div>
      </div>
      ${P.villas.length ? `<h3 style="margin:18px 0 10px">別荘</h3><div class="cards">${P.villas.map(id => { const vh = E.homeById(id); return `<div class="panel tight"><div class="scene" style="margin-bottom:8px">${NA.scenes.villa(id)}</div><b>${esc(vh.name)}</b><br><small class="sub">${esc(vh.place)}・維持費 月${esc(fmt(vh.upkeep))}</small><div style="margin-top:6px">${btn('手放す', 'confirmSellVilla', { id }, { cls: 'small ghost' })}</div></div>`; }).join('')}</div>` : ''}
      <div class="panel" style="margin-top:14px"><h3>家の設備・内装</h3>
        ${P.interiors.length ? `<div class="chips">${P.interiors.map(i => `<span class="chip">${esc(E.interiorById(i).name)}</span>`).join('')}</div>` : '<p class="sub" style="margin:0">まだ何もない。ショップで少しずつ足していける。</p>'}
      </div>
      <div class="grid2" style="margin-top:14px">
        <div class="panel"><h3>学びに投資する</h3><p class="sub" style="font-size:13px;margin:-4px 0 8px">月1回。伸ばしたい能力値を選ぶ。</p>
          ${seg(E.STAT_KEYS.map(k => [k, E.STAT_NAMES[k]]), U.learnStat, 'learnStat')}
          <div class="row" style="margin-top:10px">${NA.LEARNING.map(L => btn(esc(L.name), 'do', { fn: 'learn', p1: L.id, p2: U.learnStat }, { cls: 'small', cost: `${fmt(L.price)}・${L.desc}`, disabled: s.monthly.learned || P.cash < L.price })).join('')}</div>
        </div>
        <div class="panel"><h3>休暇を取る</h3><p class="sub" style="font-size:13px;margin:-4px 0 8px">その月は視察に出られない。</p>
          <div class="row">${NA.VACATIONS.map(V => btn(esc(V.name), 'do', { fn: 'vacation', p1: V.id }, { cls: 'small', cost: `${fmt(V.price)}・${V.desc}`, disabled: s.monthly.vacation || P.cash < V.price || s.monthly.inspected.length > 0 })).join('')}</div>
        </div>
      </div>
      <div class="panel" style="margin-top:14px"><h3>ホームパーティー</h3>
        ${isMansion ? `<p class="sub" style="font-size:13px;margin:-4px 0 8px">月1回。招く人で返ってくるものが変わる。招いた客層の大物と知り合い、人脈カードが増えることもある。</p><div class="row">${NA.PARTIES.map(p => btn(esc(p.name), 'do', { fn: 'party', p1: p.id }, { cls: 'small', cost: `${fmt(p.price)}・${p.desc}`, disabled: s.monthly.party || P.cash < p.price })).join('')}</div>` : '<p class="sub" style="margin:0">都心の邸宅に住むと、自宅でパーティーを開けるようになる。</p>'}
      </div>
      <div class="grid2" style="margin-top:14px">
        <div class="panel"><h3>家族</h3>${(() => { const f = s.family; const kids = f.children.filter(c => !c.gone); return `<p class="sub" style="margin:0 0 8px">${f.spouse ? `${esc(f.spouse.name)}と結婚している（絆 ${R(f.spouse.bond)}）` : f.partner ? `${esc(f.partner.name)}と交際中` : 'ひとり暮らし'}${kids.length ? `・子ども${kids.length}人` : ''}</p>`; })()}${btn('家族の画面へ', 'nav', { v: 'family' }, { cls: 'small' })}</div>
        <div class="panel"><h3>コレクション</h3><p class="sub" style="margin:0 0 8px">${s.collection.length}点・評価額 ${esc(fmt(NA.s3.collectionValue(s)))}</p>${btn('オークションを見る', 'shopGo', { tab: 'art' }, { cls: 'small' })}</div>
      </div>
    </div>`;
  }

  // ---------------- 寄付 ----------------
  function donateView() {
    const s = U.s; const P = s.personal;
    const low = s.businesses.filter(b => b.wage === 'low');
    const scandal = (s.flags.scandalUntil || 0) > s.turn;
    return `<h2 style="margin-bottom:6px">寄付と慈善</h2>
    <p class="sub" style="margin-top:0">寄付は個人の現金から出す。どこに出すかで、返ってくるものが変わる。同じ先に1年以内に重ねると効きめが落ちる。</p>
    <div class="kpis"><div class="kpi"><span>これまでの寄付</span><b>${esc(fmt(s.donations.total))}</b></div><div class="kpi"><span>地元への寄付</span><b>${esc(fmt(s.donations.local))}</b></div><div class="kpi"><span>個人の現金</span><b>${esc(fmt(P.cash))}</b></div><div class="kpi"><span>名前のついた建物</span><b>${s.honors.filter(h => h.type === 'building').length}</b></div></div>
    ${low.length || scandal ? `<div class="banner warn"><b>偽善と言われる危険</b>${low.length ? `給与水準が低い事業（${low.map(b => esc(b.name)).join('、')}）がある。` : ''}${scandal ? '隠した不祥事がくすぶっている。' : ''}今寄付すると炎上しやすい。</div>` : ''}
    <div class="cards">${NA.DONATIONS.map(D => {
      const disabledAll = D.disasterOnly && !(s.disaster && s.disaster.active);
      return `<div class="panel item"><h3><span class="badge" style="background:var(--brand)">${esc(D.icon)}</span> ${esc(D.name)}</h3>
        <small class="sub">${esc(D.org)}</small><p style="margin:0;font-size:14px">${esc(D.desc)}</p>
        <small>累計 <b class="num">${esc(fmt(s.donations.byType[D.id] || 0))}</b>${disabledAll ? '　<span class="warn">災害時のみ</span>' : ''}</small>
        <div class="row">${NA.DONATION_AMOUNTS.map(a => btn(esc(fmt(a)), 'confirmDonate', { id: D.id, amt: a }, { cls: 'small', disabled: disabledAll || P.cash < a })).join('')}</div></div>`;
    }).join('')}
    </div>${foundationPanel(s)}
    <div class="panel" style="margin-top:14px"><h3>これまでの寄付の成果</h3>
      ${s.donations.results.length ? `<div class="timeline">${s.donations.results.slice(0, 20).map(r => `<div class="ev"><span class="age">${r.year}年${r.month}月</span><b>${esc(r.name)}</b> ${esc(fmt(r.amt))}：${esc(r.text)}</div>`).join('')}</div>` : '<p class="sub" style="margin:0">まだ寄付していない。</p>'}
    </div>`;
  }

  // ---------------- 家族 ----------------
  const FA = NA.FAMILY;
  function childCard(s, c) {
    const f = s.family; const T = c.trait ? FA.CHILD_TRAITS[c.trait] : null;
    const st = c.staffId ? s.staff.find(p => p.id === c.staffId) : null;
    const where = c.age < 6 ? '未就学' : c.age < 12 ? '小学生' : c.age < 15 ? '中学生' : c.age < 18 ? '高校生' : c.age < 22 ? '大学生・修行中' : st ? `会社で働いている${st.assigned ? `（${esc((s.businesses.find(b => b.id === st.assigned) || {}).name || '')}）` : ''}` : c.path === 'outside' ? 'よその会社で修行中' : c.path === 'free' ? '自分の道を歩んでいる' : '社会人';
    return `<div class="panel person">
      <div class="mgrhead">${NA.scenes.face(c.face, c.female, 56, c.age)}<div class="grow"><b style="font-size:16px">${esc(s.player.sei)} ${esc(c.mei)}</b>（${Math.floor(c.age)}歳）${f.heirId === c.id ? ' <span class="tag gold">後継者</span>' : ''}<br><small class="sub">${where}</small>${T ? ` <span class="tag" title="${esc(T.desc)}">${T.name}</span>` : ''}</div></div>
      <div class="statline sm"><span>絆</span>${bar(c.bond, c.bond < 35 ? 'var(--neg)' : 'var(--gold)')}<span class="v">${R(c.bond)}</span></div>
      <div class="skills">${E.STAT_KEYS.filter(k => k !== 'vitality').map(k => `<div class="statline sm"><span>${E.STAT_NAMES[k].slice(0, 2)}</span>${bar(c.stats[k])}<span class="v">${R(c.stats[k])}</span></div>`).join('')}</div>
      ${c.age < 22 ? `<div><small class="sub">教育</small><br>${seg(Object.entries(FA.EDU).map(([k, E2]) => [k, `${E2.name} ${fmt(E2.cost)}`]), c.edu, 'setEdu', { cid: c.id })}</div>` : ''}
      ${c.age >= 18 ? `<small class="sub">後継者としての評価 <b>${NA.s3.heirScore(s, c)}</b></small>` : ''}
      <div class="row">${c.age >= 22 && !st ? btn('会社に入れる', 'do', { fn: 'childJoin', p1: c.id }, { cls: 'small' }) : ''}${c.age >= 18 && f.heirId !== c.id ? btn('後継者に指名する', 'do', { fn: 'setHeir', p1: c.id }, { cls: 'small' }) : ''}${c.age >= 18 ? [1e7, 1e8].map(a => btn(`生前贈与 ${fmt(a)}`, 'do', { fn: 'giftChild', p1: c.id, p2: a }, { cls: 'small ghost', disabled: s.personal.cash < a })).join('') : ''}</div>
    </div>`;
  }
  function familyView() {
    const s = U.s; const f = s.family; const kids = f.children.filter(c => !c.gone);
    const pts = E.inspectPoints(s) - s.monthly.inspectUsed;
    let top = '';
    if (f.spouse) {
      const T = FA.SPOUSE_TRAITS[f.spouse.trait];
      top = `<div class="panel person"><div class="mgrhead">${NA.scenes.face(f.spouse.face, f.spouse.female, 64, f.spouse.age)}<div class="grow"><small class="sub">配偶者</small><br><b style="font-size:17px">${esc(f.spouse.name)}</b>（${Math.floor(f.spouse.age)}歳） <span class="tag" title="${esc(T.desc)}">${T.name}</span><br><small class="sub">${esc(T.desc)}</small></div></div>
        <div class="statline"><span>絆</span>${bar(f.spouse.bond, f.spouse.bond < 30 ? 'var(--neg)' : 'var(--gold)')}<span class="v">${R(f.spouse.bond)}</span></div>
        <div class="row" style="align-items:center"><small class="sub">子どもを望む</small>${seg([['1', 'はい'], ['0', 'いまは考えない']], f.wantKids ? '1' : '0', 'wantKids')}<small class="sub">子ども${kids.length}/${FA.MAX_CHILDREN}人</small></div></div>`;
    } else if (f.partner) {
      top = `<div class="panel person"><div class="mgrhead">${NA.scenes.face(f.partner.face, f.partner.female, 64, f.partner.age)}<div class="grow"><small class="sub">交際中</small><br><b style="font-size:17px">${esc(f.partner.name)}</b>（${Math.floor(f.partner.age)}歳） <span class="tag">${FA.SPOUSE_TRAITS[f.partner.trait].name}</span></div></div>
        <div class="statline"><span>親密さ</span>${bar(f.partner.affection, 'var(--accent)')}<span class="v">${R(f.partner.affection)}</span></div>
        <div class="row">${btn('デートする', 'do', { fn: 'date' }, { cls: 'small', cost: fmt(FA.DATE_COST * E.homeGrade(s)), disabled: s.monthly.date })}</div>
        <p style="margin:10px 0 6px"><b>プロポーズする</b> <small class="sub">親密さ65以上が目安。断られると親密さが下がる。</small></p>
        <div class="stack" style="gap:6px">${FA.WEDDINGS.map(W => `<button class="btn opt" data-a="do" data-fn="propose" data-p1="${W.id}" ${s.personal.cash < W.price ? 'disabled' : ''}><span class="grow"><b>${esc(W.name)}</b><small>${esc(W.desc)}</small></span><span class="r">${esc(fmt(W.price))}</span></button>`).join('')}</div></div>`;
    } else {
      top = `<div class="panel"><h3>ひとり</h3><p class="sub" style="margin:0 0 10px">仕事に打ちこむのも人生。出会いを探すこともできる。魅力が高いほど、うまくいきやすい。</p>${btn('結婚相談所で出会いを探す', 'do', { fn: 'seekLove' }, { cls: 'primary', cost: `${fmt(FA.SEEK_COST)}・月1回`, disabled: s.monthly.seek || s.personal.cash < FA.SEEK_COST })}</div>`;
    }
    const cost = NA.s3.personalCost(s) - s.collection.reduce((a, it) => a + NA.COLLECT.CATS[it.cat].upkeep, 0) - s.clubs.reduce((a, m) => a + NA.s3.clubDef(m.id).monthly, 0);
    return `<h2 style="margin-bottom:6px">家族</h2>
      <p class="sub" style="margin-top:0">家族の絆は、あなたが働きすぎると少しずつ離れていく。月に一度「家族と過ごす」と、視察ポイントを1つ使うかわりに絆が深まる。子どもは15歳で性格が決まり、22歳で進路を選ぶ。</p>
      <div class="kpis"><div class="kpi"><span>家族の生活費・教育費</span><b>${esc(fmt(cost))}／月</b></div><div class="kpi"><span>後継者</span><b>${f.heirId ? esc(s.player.sei + ' ' + (NA.s3.childById(s, f.heirId) || {}).mei) : '未定'}</b></div><div class="kpi"><span>今月の時間</span><b>視察ポイント あと${pts}</b></div></div>
      <div class="row" style="margin:12px 0">${btn('家族と過ごす', 'do', { fn: 'familyTime' }, { cls: 'primary', cost: '視察ポイント1・絆＋', disabled: s.monthly.familyTime || pts < 1 || (!f.spouse && !kids.length) })}</div>
      ${f.parent || (f.siblings || []).length ? `<div class="panel tight" style="margin-bottom:12px"><small class="sub">${f.parent ? `先代：${esc(f.parent.name)}（${f.parent.alive ? '会長として隠居中' : '故人'}）` : ''}${(f.siblings || []).length ? `　きょうだい：${f.siblings.map(x => esc(x.mei)).join('・')}` : ''}</small></div>` : ''}
      <div class="cards people">${top}</div>
      ${kids.length ? `<h3 style="margin-top:18px">子どもたち</h3><div class="cards people">${kids.map(c => childCard(s, c)).join('')}</div>` : ''}
      <p class="sub" style="font-size:12px;margin-top:14px">生前贈与は年110万円を超える分に20%の贈与税がかかるが、亡くなったときの相続税（${C.INHERITANCE_RATE * 100}%）より軽い。ただし大金を渡して心が離れていると、道楽者になりやすい。</p>`;
  }

  // ---------------- コレクション ----------------
  const CO = NA.COLLECT;
  function collectionBody(s) {
    const P = s.personal; const eye = s.player.stats.eye;
    const lots = s.auction.lots; const next = Math.max(0, CO.REFRESH - (s.turn - s.auction.turn));
    const idx = Object.entries(CO.CATS).map(([k, c]) => { const v = s.collectIdx[k]; return `<span class="tag" style="color:${v >= 1 ? 'var(--pos)' : 'var(--neg)'}">${c.name} ${v >= 1 ? '▲' : '▼'}${(v * 100).toFixed(0)}</span>`; }).join('');
    return `<div class="panel"><div class="row" style="align-items:center"><h3 style="margin:0">${CO.HOUSE}の今月の出品</h3><small class="sub">あと${next}か月で入れ替わる</small><div class="grow"></div><small class="sub">相場（100が基準）</small>${idx}</div>
      <p class="sub" style="font-size:12px;margin:6px 0 10px">予想価格は目利きが低いほど本当の価値からずれる（いまの目利き ${R(eye)}）。目利き50以上だと、怪しい品に気づけることがある。入札は個人の現金から。</p>
      <div class="cards">${lots.length ? lots.map(l => { const C2 = CO.CATS[l.cat]; return `<div class="panel item"><h3><span class="badge" style="background:${C2.color}">${C2.icon}</span> ${esc(l.name)}</h3>
        <small class="sub">${C2.name}・ランク${'★'.repeat(l.grade + 1)}${l.horse ? `・2歳馬・素質 ${eye >= 50 ? l.horse.speed : '？'}` : ''}</small>
        <div class="price">予想 ${esc(fmt(l.est))}</div>${l.warn ? '<small class="neg">鑑定書に気になる点がある……</small>' : ''}
        ${C2.upkeep ? `<small class="sub">維持費 月${esc(fmt(C2.upkeep))}</small>` : ''}
        <div class="stack" style="gap:6px">${CO.BIDS.map(B => { const price = Math.round(l.est * B.mult / 10000) * 10000; return `<button class="btn opt" data-a="do" data-fn="bid" data-p1="${l.id}" data-p2="${B.id}" ${P.cash < price ? 'disabled' : ''}><span class="grow"><b>${B.name}</b><small>落札できる見込み 約${Math.round(B.win * 100)}%</small></span><span class="r">${esc(fmt(price))}</span></button>`; }).join('')}</div></div>`; }).join('') : '<p class="sub">今月の出品はすべて終わった。</p>'}</div></div>
      <h3 style="margin:18px 0 10px">わたしのコレクション（${s.collection.length}点・評価額 ${esc(fmt(NA.s3.collectionValue(s)))}）</h3>
      ${s.collection.length ? `<div class="scroll"><table><thead><tr><th>品</th><th>種類</th><th>買値</th><th>いまの評価</th><th></th></tr></thead><tbody>${s.collection.slice().reverse().map(it => { const C2 = CO.CATS[it.cat]; const v = NA.s3.itemValue(s, it); return `<tr><td>${esc(it.name)}${it.horse ? `<br><small class="sub">${it.horse.age}歳・素質${it.horse.speed}・${it.horse.wins}勝${it.horse.retired ? '・引退' : ''}</small>` : ''}${it.appraised && !it.fake ? ' <span class="tag pos">鑑定済み</span>' : ''}${it.revealed ? ' <span class="tag neg">偽物</span>' : ''}</td><td>${C2.name}</td><td>${esc(fmt(it.paid))}</td><td class="${v >= it.paid ? 'pos' : 'neg'}">${esc(fmt(v))}</td><td><div class="row" style="gap:4px;flex-wrap:nowrap">${btn('売る', 'confirmSellItem', { id: it.id }, { cls: 'small' })}${!it.appraised && C2.fake ? btn('鑑定', 'do', { fn: 'appraise', p1: it.id }, { cls: 'small ghost' }) : ''}${it.cat === 'wine' ? btn('開ける', 'do', { fn: 'drinkWine', p1: it.id }, { cls: 'small ghost' }) : ''}${it.cat !== 'wine' && it.cat !== 'horse' ? btn('寄贈', 'confirmDonateItem', { id: it.id }, { cls: 'small ghost' }) : ''}</div></td></tr>`; }).join('')}</tbody></table></div>` : '<p class="sub">まだ何も持っていない。小さな一品から始めよう。</p>'}
      <p class="sub" style="font-size:12px;margin-top:10px">売るときは手数料${CO.FEE * 100}%。相場は景気に連動して上下する。同じ種類を5点、まとまった価値でそろえると「名コレクター」。1億円以上の品を美術館に寄贈すると、あなたの名前の展示室ができる。クラシックカーと競走馬は維持費がかかる。馬は4・6・10・12月にレースに出て、12月の「灯浦記念」は大一番。</p>`;
  }

  // ---------------- 財団 ----------------
  function foundationPanel(s) {
    const f = s.foundation; const FD = NA.FOUNDATION;
    if (f) {
      const T = FD.THEMES[f.theme];
      return `<div class="panel" style="margin-top:14px"><h3>${esc(f.name)} <span class="tag">${T.name}</span></h3>
        <div class="kpis"><div class="kpi"><span>基金</span><b>${esc(fmt(f.endow))}</b></div><div class="kpi"><span>年間の助成</span><b>${esc(fmt(f.endow * FD.GRANT_RATE))}</b></div><div class="kpi"><span>これまでの助成</span><b>${esc(fmt(f.granted))}</b></div><div class="kpi"><span>設立から</span><b>${Math.floor((s.turn - f.turn) / 12)}年</b></div></div>
        <p class="sub" style="font-size:13px">${esc(T.desc)} 基金は運用益（景気しだい）で増え、毎年その${FD.GRANT_RATE * 100}%を助成に回す。基金は相続税の対象にならない。</p>
        <div class="row"><small class="sub">基金に加える</small>${[1e7, 1e8, 1e9, 1e10].map(a => btn(fmt(a), 'do', { fn: 'addEndowment', p1: a }, { cls: 'small', disabled: s.personal.cash < a })).join('')}</div></div>`;
    }
    const th = U.fdTheme || 'edu';
    return `<div class="panel" style="margin-top:14px"><h3>自分の財団を設立する</h3>
      <p class="sub" style="font-size:13px;margin-top:-4px">基金を預けると、運用益から毎年自動で助成を続ける。長く続けるほどレガシーが積み上がり、基金は相続税もかからない。最初の基金は${esc(fmt(FD.MIN))}から。</p>
      ${seg(Object.entries(FD.THEMES).map(([k, T]) => [k, T.name]), th, 'fdTheme')}
      <p style="font-size:14px;margin:8px 0">${esc(FD.THEMES[th].desc)}</p>
      <div class="row">${[3e7, 1e8, 1e9, 1e10].map(a => btn(`${fmt(a)}で設立`, 'do', { fn: 'foundFoundation', p1: th, p2: a }, { cls: a === 3e7 ? 'primary small' : 'small', disabled: s.personal.cash < a })).join('')}</div></div>`;
  }

  // ---------------- 社交クラブ ----------------
  function clubsPanel(s) {
    return `<h3 style="margin:22px 0 6px">社交クラブ</h3><p class="sub" style="margin:0 0 10px;font-size:13px">入るたびに会費がかかり、付き合いで仕事量も少し増える。そのかわり評判がじわじわ上がり、そこでしか会えない人と縁ができる。</p>
      <div class="cards">${NA.CLUBS.map(c => { const m = s.clubs.find(x => x.id === c.id); const can = c.req(s); return `<div class="panel item ${m ? 'owned' : ''}"><h3><span class="badge" style="background:var(--brand)">${c.icon}</span> ${esc(c.name)}</h3>
        <p style="margin:0;font-size:14px">${esc(c.desc)}</p>
        <small class="sub">入会金 ${esc(fmt(c.fee))}・会費 月${esc(fmt(c.monthly))}・仕事量 +${c.work}</small>
        ${m ? `<span class="tag gold">会員（${Math.floor((s.turn - m.joined) / 12)}年目）</span>${btn('退会する', 'do', { fn: 'leaveClub', p1: c.id }, { cls: 'small ghost' })}` : `${can ? '' : `<small class="warn">条件：${esc(c.reqText)}</small>`}${btn('入会する', 'do', { fn: 'joinClub', p1: c.id }, { cls: 'primary small', disabled: !can || s.personal.cash < c.fee })}`}</div>`; }).join('')}</div>`;
  }

  // ---------------- 名誉 ----------------
  function honorView() {
    const s = U.s; const e = E.computeLegacy(s);
    const names = { business: 'グループの規模', charity: '寄付と慈善', honor: '名誉', family: '家族と幸せ', culture: '文化と収集', people: '育てた人材', town: '町への貢献' };
    const mx = Math.max(1, ...Object.values(e.parts));
    const got = t => s.honors.filter(h => h.type === t);
    return `<h2 style="margin-bottom:6px">名誉と一代記</h2>
      <p class="sub" style="margin-top:0">人生の終わりに、この点数で一代が振り返られる。お金だけでなく、家族・寄付・名誉・町への貢献がすべて数えられる。</p>
      <div class="grid2"><div class="panel"><h3>いまのレガシー <b class="num" style="font-size:22px">${e.total}</b>点</h3>${Object.entries(e.parts).map(([k, v]) => `<div class="hbar"><span>${names[k]}</span><div class="track"><i style="left:0;width:${v / mx * 100}%;background:var(--gold)"></i></div><span class="v">${v}</span></div>`).join('')}
        <p class="sub" style="font-size:12px;margin:8px 0 0">このまま終わると『${esc(NA.ENDINGS[e.id].hidden ? '？？？（隠しエンディング）' : NA.ENDINGS[e.id].title)}』になりそうだ。${(s.dynasty || []).length ? `一族の点数の合計は${e.dynasty}点。` : ''}</p>
        <div class="row" style="margin-top:8px">${btn('エンディング図鑑', 'openGallery', {}, { cls: 'small ghost' })}</div></div>
      <div class="panel"><h3>人生の歩み</h3><div class="timeline" style="max-height:340px;overflow:auto">${s.chronicle.filter(c => (c.gen || 1) === (s.generation || 1)).reverse().slice(0, 40).map(c => `<div class="ev ${c.big ? 'big' : ''}"><span class="age">${c.age}歳</span>${esc(c.text)}</div>`).join('')}</div></div></div>
      <h3 style="margin:18px 0 10px">名誉の一覧</h3>
      <div class="cards honors">${NA.HONOR_DEFS.map(d => { const g = got(d.type); return `<div class="panel tight ${g.length ? 'owned' : ''}" style="${g.length ? '' : 'opacity:.6'}"><b>${g.length ? '🏅 ' : ''}${esc(d.name)}</b>${g.length > 1 ? ` ×${g.length}` : ''}<br><small class="sub">${g.length ? esc(g[0].text) : esc(d.hint)}</small><br><small class="sub">${d.pts}点</small></div>`; }).join('')}
        ${s.honors.filter(h => h.type === 'building').map(h => `<div class="panel tight owned"><b>🏛 ${esc(h.name)}</b><br><small class="sub">${esc(h.text)}</small></div>`).join('')}</div>`;
  }

  // ---------------- ショップ ----------------
  function shopView() {
    const s = U.s; const P = s.personal; const t = U.shopTab; const land = s.economy.land;
    const tabs = [['home', '住まい'], ['villa', '別荘'], ['interior', '内装・設備'], ['vehicle', '乗り物'], ['art', 'コレクション']];
    let body = '';
    if (t === 'home' || t === 'villa') {
      body = NA.HOMES.filter(h => h.kind === (t === 'home' ? 'main' : 'villa')).map(h => {
        const owned = t === 'home' ? P.homeId === h.id : P.villas.includes(h.id);
        const price = R(h.price * land / 10000) * 10000;
        const back = t === 'home' ? (P.homeValue || 0) : 0;
        const can = h.price ? P.cash + back >= price : true;
        return `<div class="panel item ${owned ? 'owned' : ''}"><h3>${esc(h.name)} <span class="tag">グレード${h.grade}</span></h3><small class="sub">${esc(h.place)}</small>
          <div class="price">${h.rent ? `家賃 月${esc(fmt(h.rent))}` : esc(fmt(price))}</div>
          ${h.upkeep ? `<small class="sub">維持費 月${esc(fmt(h.upkeep))}</small>` : ''}
          <p style="margin:0;font-size:14px">${esc(h.desc)}</p>
          ${h.effects.length ? `<ul>${h.effects.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
          ${owned ? '<span class="tag gold">住んでいる</span>' : btn(t === 'home' ? (h.rent ? '引っ越す' : '買って引っ越す') : '買う', 'confirmHome', { id: h.id }, { cls: 'primary', disabled: !can, cost: t === 'home' && back ? `今の家の売却 ${fmt(back)} を充当` : null })}
        </div>`;
      }).join('');
    } else if (t === 'interior') {
      const g = E.homeGrade(s);
      body = NA.INTERIORS.map(it => {
        const owned = P.interiors.includes(it.id);
        return `<div class="panel item ${owned ? 'owned' : ''}"><h3>${esc(it.name)}</h3><div class="price">${it.price ? esc(fmt(it.price)) : '購入費なし'}</div>${it.upkeep ? `<small class="sub">維持費 月${esc(fmt(it.upkeep))}</small>` : ''}<p style="margin:0;font-size:14px">${esc(it.desc)}</p>
          ${g < it.minGrade ? `<small class="warn">住まいグレード${it.minGrade}以上で置ける</small>` : ''}
          ${owned ? `<span class="tag gold">設置済み</span>${it.upkeep ? btn('やめる', 'do', { fn: 'removeInterior', p1: it.id }, { cls: 'small ghost' }) : ''}` : btn('手に入れる', 'do', { fn: 'buyInterior', p1: it.id }, { cls: 'primary', disabled: g < it.minGrade || P.cash < it.price })}</div>`;
      }).join('');
    } else if (t === 'vehicle') {
      const back = (E.vehicleById(P.vehicleId).price || 0) * 0.5;
      body = NA.VEHICLES.map(v => {
        const owned = P.vehicleId === v.id;
        return `<div class="panel item ${owned ? 'owned' : ''}"><h3>${esc(v.name)}</h3><div class="price">${v.price ? esc(fmt(v.price)) : '0円'}</div>${v.upkeep ? `<small class="sub">維持費 月${esc(fmt(v.upkeep))}</small>` : ''}<p style="margin:0;font-size:14px">${esc(v.desc)}</p>
          <ul><li>視察ポイント ${v.inspect}／月</li>${v.attention ? `<li>世間の目 +</li>` : ''}${v.stressRecover ? `<li>ストレス回復 +${v.stressRecover}</li>` : ''}</ul>
          ${owned ? '<span class="tag gold">乗っている</span>' : btn('乗り換える', 'do', { fn: 'buyVehicle', p1: v.id }, { cls: 'primary', disabled: P.cash + back < v.price, cost: back ? `下取り ${fmt(back)}` : null })}</div>`;
      }).join('');
    } else {
      return `<div class="row" style="margin-bottom:12px"><h2 style="margin:0">ショップ</h2><div class="grow"></div><span class="sub">個人の現金 <b class="num">${esc(fmt(P.cash))}</b></span></div>
      <div class="row" style="margin-bottom:14px">${seg(tabs, t, 'shopTab')}</div>${collectionBody(s)}`;
    }
    return `<div class="row" style="margin-bottom:12px"><h2 style="margin:0">ショップ</h2><div class="grow"></div><span class="sub">個人の現金 <b class="num">${esc(fmt(P.cash))}</b></span></div>
      <div class="row" style="margin-bottom:14px">${seg(tabs, t, 'shopTab')}</div>
      ${t === 'home' || t === 'villa' ? `<p class="sub" style="margin-top:-6px;font-size:13px">物件の値段は地価に連動する（今の地価指数 ${land.toFixed(2)}）。</p>` : ''}
      <div class="cards">${body}</div>`;
  }

  // ---------------- 財務 ----------------
  function lineChart(series, H = 220) {
    const W = 800, pad = { l: 64, r: 12, t: 12, b: 26 };
    const all = series.flatMap(x => x.vals); if (!all.length) return '<p class="sub">まだデータがない。</p>';
    let mx = Math.max(...all, 1), mn = Math.min(...all, 0);
    const n = series[0].vals.length; const X = i => pad.l + (W - pad.l - pad.r) * (n <= 1 ? 0 : i / (n - 1)); const Y = v => pad.t + (H - pad.t - pad.b) * (1 - (v - mn) / (mx - mn || 1));
    const ticks = [mn, (mn + mx) / 2, mx];
    const years = U.s.history; const yt = [];
    for (let i = 0; i < n; i++) { const h = years[years.length - n + i]; if (h && h.month === 1 && (n < 150 || h.year % 5 === 0)) yt.push([i, h.year]); }
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="推移のグラフ">
      ${ticks.map(t => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(t)}" y2="${Y(t)}" stroke="currentColor" opacity=".12"/><text x="${pad.l - 6}" y="${Y(t) + 4}" text-anchor="end" font-size="11" fill="currentColor" opacity=".6">${esc(fmt(t))}</text>`).join('')}
      ${mn < 0 ? `<line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="currentColor" opacity=".35"/>` : ''}
      ${yt.map(([i, y]) => `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".6">${y}</text>`).join('')}
      ${series.map(sr => `<polyline fill="none" stroke="${sr.color}" stroke-width="2.2" vector-effect="non-scaling-stroke" points="${sr.vals.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/>`).join('')}
    </svg><div class="legend">${series.map(sr => `<span><i style="background:${sr.color}"></i>${esc(sr.label)}</span>`).join('')}</div>`;
  }

  function financeView() {
    const s = U.s; const H = s.history; const r = s.lastReport;
    const debts = s.loans.reduce((a, l) => a + l.amount, 0);
    const V = E.companyValue(s); const pa = E.personalAssets(s);
    const maxAbs = Math.max(1, ...s.businesses.map(b => Math.abs(b.last ? b.last.profit * b.share : 0)));
    const recent = H.slice(-36);
    const bl = E.bankLoanLimit(s), sl = E.shortLoanLimit(s);
    const amts = [1e6, 1e7, 1e8, 1e9].filter(a => a <= Math.max(s.company.cash, s.personal.cash, bl, sl) * 1.01);
    return `<h2 style="margin-bottom:10px">財務</h2>
    <div class="kpis"><div class="kpi"><span>会社の現金</span><b class="${s.company.cash < 0 ? 'neg' : ''}">${esc(fmt(s.company.cash))}</b></div><div class="kpi"><span>会社の価値</span><b>${esc(fmt(V))}</b></div><div class="kpi"><span>借入残高</span><b>${esc(fmt(debts))}</b></div><div class="kpi"><span>個人資産</span><b>${esc(fmt(pa.total))}</b><small class="sub">現金${esc(fmt(pa.cash))}・不動産${esc(fmt(pa.realty))}${pa.collection ? `・収集品など${esc(fmt(pa.collection))}` : ''}</small></div></div>
    ${s.warning ? `<div class="banner warn"><b>資金繰り注意</b>${esc(s.warning)}</div>` : ''}
    <div class="panel"><h3>資産の推移</h3>${lineChart([
      { label: '会社の価値', color: 'var(--brand)', vals: H.map(h => h.companyValue) },
      { label: '会社の現金', color: 'var(--gold)', vals: H.map(h => h.companyCash) },
      { label: '個人資産', color: 'var(--accent)', vals: H.map(h => h.personal) },
    ])}</div>
    <div class="grid2" style="margin-top:14px">
      <div class="panel"><h3>先月の会社の損益</h3>${r ? `<dl class="kv">
        ${r.biz.map(b => `<dt>${esc(b.name)}</dt><dd class="${b.profit < 0 ? 'neg' : ''}">${esc(fmt(b.profit))}</dd>`).join('')}
        ${r.staffPay ? `<dt>部下の給与</dt><dd>-${esc(fmt(r.staffPay))}</dd>` : ''}<dt>借入の利息</dt><dd>-${esc(fmt(r.interest))}</dd><dt><b>税引前利益</b></dt><dd><b>${esc(fmt(r.profit))}</b></dd><dt>法人税</dt><dd>-${esc(fmt(r.tax))}</dd><dt>役員報酬</dt><dd>-${esc(fmt(r.salary))}</dd></dl>` : '<p class="sub">月末に集計される。</p>'}</div>
      <div class="panel"><h3>事業ごとの利益（先月）</h3>
        ${s.businesses.map(b => { const p = b.last ? b.last.profit * b.share : 0; const w = Math.abs(p) / maxAbs * 50; return `<div class="hbar"><span>${esc(b.name)}</span><div class="track"><i style="${p >= 0 ? `left:50%;width:${w}%;background:var(--pos)` : `right:50%;width:${w}%;background:var(--neg)`}"></i></div><span class="v ${p < 0 ? 'neg' : ''}">${esc(fmt(p))}</span></div>`; }).join('')}
        <h3 style="margin-top:16px">月の利益（直近3年）</h3>${lineChart([{ label: '税引前利益', color: 'var(--pos)', vals: recent.map(h => h.profit) }], 160)}
      </div>
    </div>
    <div class="grid2" style="margin-top:14px">
      <div class="panel"><h3>お金を動かす</h3>
        <p style="margin:0 0 6px"><b>役員報酬</b></p><select id="salary-sel">${C.SALARY_OPTIONS.map(x => `<option value="${x}" ${x === s.personal.salary ? 'selected' : ''}>月 ${esc(fmt(x))}</option>`).join('')}</select>
        <p style="margin:14px 0 6px"><b>臨時配当</b> <small class="sub">会社→個人（税${C.DIVIDEND_TAX * 100}%）</small></p><div class="row">${amts.map(a => btn(esc(fmt(a)), 'do', { fn: 'dividend', p1: a }, { cls: 'small', disabled: s.company.cash < a })).join('') || '<small class="sub">会社の現金が少ない</small>'}</div>
        <p style="margin:14px 0 6px"><b>個人資産を会社に入れる</b></p><div class="row">${amts.map(a => btn(esc(fmt(a)), 'do', { fn: 'inject', p1: a }, { cls: 'small', disabled: s.personal.cash < a })).join('') || '<small class="sub">個人の現金が少ない</small>'}</div>
      </div>
      <div class="panel"><h3>借入</h3>
        <p style="margin:0 0 6px"><b>銀行融資</b> <small class="sub">月0.6%・5年返済・あと${esc(fmt(bl))}まで</small></p><div class="row">${[1e7, 1e8, 1e9, 1e10].filter(a => a <= bl).map(a => btn(esc(fmt(a)), 'do', { fn: 'bankLoan', p1: a }, { cls: 'small' })).join('') || '<small class="sub">いまは借りられない</small>'}</div>
        <p style="margin:14px 0 6px"><b>高金利の短期借入</b> <small class="sub">月2%・6か月後に一括・あと${esc(fmt(sl))}まで</small></p><div class="row">${[1e6, 1e7, 1e8].filter(a => a <= sl).map(a => btn(esc(fmt(a)), 'do', { fn: 'shortLoan', p1: a }, { cls: 'small' })).join('') || '<small class="sub">いまは借りられない</small>'}</div>
        <p style="margin:14px 0 6px"><b>知人に頭を下げる</b> <small class="sub">5年に1度・無利子</small></p>${btn('頼みに行く', 'do', { fn: 'friendLoan' }, { cls: 'small', disabled: s.turn - s.friendLoanTurn < C.FRIEND_LOAN_COOLDOWN })}
        ${s.loans.length ? `<div class="scroll" style="margin-top:12px"><table><thead><tr><th>借入</th><th>残高</th><th>金利/月</th><th>残り</th><th></th></tr></thead><tbody>${s.loans.map((l, i) => `<tr><td>${{ bank: '銀行融資', short: '短期借入', friend: '知人から' }[l.kind]}</td><td>${esc(fmt(l.amount))}</td><td>${(l.rate * 100).toFixed(1)}%</td><td>${l.left}か月</td><td>${btn('返す', 'do', { fn: 'repayLoan', p1: i }, { cls: 'small', disabled: s.company.cash < l.amount })}</td></tr>`).join('')}</tbody></table></div>` : ''}
      </div>
    </div>`;
  }

  // ---------------- セーブ・設定 ----------------
  function menuView() {
    const s = U.s;
    return `<h2 style="margin-bottom:10px">セーブ・設定</h2>
    ${!NA.save.available() ? '<div class="banner warn">この環境ではブラウザ保存が使えません。「書き出し」でテキストを控えてください。</div>' : ''}
    <div class="panel"><h3>セーブスロット</h3>
      ${NA.save.SLOTS.map(k => { const r = NA.save.read(k); const m = r && r.meta; return `<div class="row" style="padding:10px 0;border-bottom:1px solid var(--line)"><div class="grow"><b>スロット${k}</b>　${m ? `${esc(m.name)}・${m.year}年${m.month}月・${m.age}歳・${esc(fmt(m.value))}` : '<span class="sub">空き</span>'}</div>${btn('ここに保存', 'saveSlot', { slot: k }, { cls: 'small primary' })}${m ? btn('読み込む', 'loadSlot', { slot: k }, { cls: 'small' }) : ''}</div>`; }).join('')}
      <p class="sub" style="font-size:13px;margin:10px 0 0">月を進めるたびに自動でオートセーブされます（タイトルの「つづきから」）。</p>
    </div>
    <div class="grid2" style="margin-top:14px">
      <div class="panel"><h3>書き出し・読み込み</h3><p class="sub" style="font-size:13px;margin:-4px 0 10px">別の端末に持っていったり、控えを取ったりできる。</p><div class="row">${btn('書き出す', 'openExport')}${btn('読み込む', 'openImport')}</div></div>
      <div class="panel"><h3>一代記を締めくくる</h3><p class="sub" style="font-size:13px;margin:-4px 0 10px">${C.RETIRE_MIN_AGE}歳から引退できる。引退すると人生の振り返りに進む。</p>${btn('引退する', 'confirmRetire', {}, { disabled: s.player.age < C.RETIRE_MIN_AGE, cls: 'accent' })}</div>
    </div>
    <div class="row" style="margin-top:14px">${btn('遊び方', 'openHelp')}${btn('タイトルへ戻る', 'confirmTitle', {}, { cls: 'ghost' })}</div>`;
  }

  // ---------------- エンディング ----------------
  function endingScreen() {
    const s = U.s; const e = s.ending || E.computeLegacy(s); const ED = NA.ENDINGS[e.id];
    const names = { business: 'グループの規模', charity: '寄付と慈善', honor: '名誉', family: '家族と幸せ', culture: '文化と収集', people: '育てた人材', town: '町への貢献' };
    const mx = Math.max(1, ...Object.values(e.parts));
    const H = s.history;
    if (NA.s4) NA.s4.markSeen(e.id);
    const gen = s.generation || 1;
    const myChron = s.chronicle.filter(c => (c.gen || 1) === gen);
    const flash = myChron.filter(c => c.big).slice(-12);
    const heir = NA.s4 && NA.s4.heirOf(s);
    const delay = Math.min(12, flash.length) * 0.7 + 0.6;
    return `<div class="ending">
      <div class="sobato" aria-label="走馬灯">${flash.map((c, i) => `<div class="sl" style="animation-delay:${(i * 0.7).toFixed(1)}s"><span>${c.age}歳</span>${esc(c.text)}</div>`).join('')}</div>
      <div class="hero reveal" style="animation-delay:${delay.toFixed(1)}s">${ED.hidden ? '<div class="hiddenmark">隠しエンディング</div>' : ''}<div style="opacity:.75;letter-spacing:.25em">${gen > 1 ? `${gen}代目　` : ''}<div style="opacity:.75;letter-spacing:.25em">${esc(s.player.sei)} ${esc(s.player.mei)}　${e.reason === 'retire' ? `${e.age}歳で引退` : `享年${e.age}`}</div>
        <h1>『${esc(ED.title)}』</h1><p style="max-width:560px;margin:0 auto;opacity:.92;line-height:1.9">${esc(ED.text)}</p>
        <div style="margin-top:20px;font-size:15px">レガシーの点数</div><div style="font-size:52px;font-weight:800" class="num">${e.total}</div></div>
      <div class="grid2" style="margin-top:16px">
        <div class="panel"><h3>点数の内訳</h3>${Object.entries(e.parts).map(([k, v]) => `<div class="hbar"><span>${names[k]}</span><div class="track"><i style="left:0;width:${v / mx * 100}%;background:var(--gold)"></i></div><span class="v">${v}</span></div>`).join('')}</div>
        <div class="panel"><h3>遺したもの</h3><dl class="kv">
          <dt>会社の価値</dt><dd>${esc(fmt(e.companyValue))}</dd><dt>個人資産</dt><dd>${esc(fmt(e.personal))}</dd><dt>相続税（見込み）</dt><dd>-${esc(fmt(e.inheritTax))}</dd>
          <dt>寄付の累計</dt><dd>${esc(fmt(s.donations.total))}</dd><dt>事業の数</dt><dd>${s.businesses.length}</dd><dt>生涯の平均幸福度</dt><dd>${R(e.avgHappy)}</dd><dt>庶民からの評判</dt><dd>${R(s.rep.common)}</dd><dt>破産の回数</dt><dd>${s.bankruptcies.length}</dd></dl>
          ${s.honors.length ? `<h3 style="margin-top:12px">名誉</h3><div class="chips">${s.honors.map(h => `<span class="chip">${esc(h.name)}</span>`).join('')}</div>` : ''}
          ${e.foundation ? `<p style="font-size:13px;margin:10px 0 0">財団の基金 ${esc(fmt(e.foundation))} は相続税の対象外として、これからも助成を続ける。</p>` : ''}${e.gifts ? `<p style="font-size:13px;margin:6px 0 0">生前贈与で子どもたちに渡した額：${esc(fmt(e.gifts))}</p>` : ''}
          <h3 style="margin-top:12px">後継者</h3>${e.heir ? `<p style="margin:0"><b>${esc(e.heir.name)}</b>（${esc(NA.FAMILY.CHILD_TRAITS[e.heir.trait] ? NA.FAMILY.CHILD_TRAITS[e.heir.trait].name : '')}）・後継者としての評価 <b>${e.heir.score}</b>　${e.heir.score >= 80 ? '会社は安泰だ。' : e.heir.score >= 55 ? '周りが支えれば、きっと大丈夫。' : '番頭たちは、少し不安そうにしている。'}</p>` : '<p class="sub" style="margin:0">後継者を指名しなかった。会社は役員会に託された。</p>'}</div>
      </div>
      <div class="panel" style="margin-top:16px"><h3>一代の資産の推移</h3>${lineChart([{ label: '会社の価値', color: 'var(--brand)', vals: H.map(h => h.companyValue) }, { label: '個人資産', color: 'var(--accent)', vals: H.map(h => h.personal) }])}</div>
      ${(s.dynasty || []).length ? `<div class="panel" style="margin-top:16px"><h3>${esc(s.player.sei)}家の系譜　<small class="sub">一族の点数 合計 <b class="num">${e.dynasty}</b></small></h3><div class="scroll"><table><thead><tr><th>代</th><th>名前</th><th>期間</th><th>結末</th><th>会社の価値</th><th>点数</th></tr></thead><tbody>
        ${[...s.dynasty, { gen, name: `${s.player.sei} ${s.player.mei}`, from: s.genStart ? s.genStart.year : 2000, to: s.year, ending: e.id, value: e.companyValue, total: e.total }].map(d => `<tr><td>${d.gen}代目</td><td>${esc(d.name)}</td><td>${d.from}〜${d.to}年</td><td>『${esc(NA.ENDINGS[d.ending].title)}』</td><td>${esc(fmt(d.value))}</td><td><b>${d.total}</b></td></tr>`).join('')}</tbody></table></div></div>` : ''}
      <div class="panel" style="margin-top:16px"><h3>人生の歩み</h3><div class="timeline">${myChron.map(c => `<div class="ev ${c.big ? 'big' : ''}"><span class="age">${c.age}歳</span>${esc(c.text)}</div>`).join('')}</div></div>
      <div class="panel succeed" style="margin-top:20px;text-align:center">${heir ? `<h3>物語は、次の代へ</h3><p class="sub" style="margin:0 0 12px">後継者の${esc(s.player.sei)} ${esc(heir.mei)}（${Math.floor(heir.age)}歳）が会社を継ぐ。相続税を払い、${gen + 1}代目として灯浦の街で続きを生きる。</p>${btn(`${gen + 1}代目として続ける`, 'confirmSucceed', {}, { cls: 'accent' })}` : `<p class="sub" style="margin:0">後継者を指名していなかったので、物語はここで終わる。（家族の画面で後継者を指名しておくと、次の代として続けられる）</p>`}</div>
      <div class="row" style="margin-top:14px;justify-content:center">${btn('エンディング図鑑', 'openGallery', {}, { cls: 'ghost' })}${btn('タイトルへ', 'toTitle', {}, { cls: 'primary' })}</div>
    </div>`;
  }

  // ---------------- モーダル ----------------
  function modalHtml() {
    const m = U.modal; const s = U.s;
    let inner = '', cls = '';
    if (m.type === 'event') {
      const p = m.pend; const ev = NA.EVENTS.find(e => e.id === p.id);
      if (!m.result) {
        inner = `<div class="mh"><span class="cat cat-${esc(p.cat)}">${esc(p.cat)}</span><h2>${esc(p.title)}</h2>${p.major ? '<span class="tag warn">重要</span>' : ''}</div>
        <div class="mb"><p class="eventtext">${esc(p.text)}</p>
        ${ev.choices.map((c, i) => { const ok = E.choiceAvailable(s, p, i); return `<button class="choice" data-a="choice" data-i="${i}" ${ok ? '' : 'disabled'}>${esc(c.label)}${c.hint ? `<small class="sub">${esc(c.hint)}</small>` : ''}${!ok && c.reqText ? `<small class="neg">条件：${esc(c.reqText)}</small>` : ''}</button>`; }).join('')}</div>`;
      } else {
        const rd = m.result.repDelta || {};
        const ch = Object.entries(rd).filter(([, v]) => Math.abs(v) >= 0.5).map(([k, v]) => `<span class="tag" style="color:${repColor(v)}">${E.REP_NAMES[k]} ${v > 0 ? '+' : ''}${v.toFixed(0)}</span>`).join(' ');
        inner = `<div class="mh"><span class="cat cat-${esc(p.cat)}">${esc(p.cat)}</span><h2>${esc(p.title)}</h2></div>
        <div class="mb"><p class="sub" style="margin:0">あなたの選択：${esc(m.result.choice)}</p><div class="result">${esc(m.result.text)}</div>${ch ? `<div class="row" style="margin-top:10px">${ch}</div>` : ''}</div>
        <div class="mf">${btn(s.pending.length ? '次の出来事へ' : '続ける', 'eventNext', {}, { cls: 'primary' })}</div>`;
      }
    } else if (m.type === 'report') {
      const r = s.lastReport; const ag = U.reportAgg; cls = 'wide';
      const rd = Object.entries(r.repDelta || {}).filter(([, v]) => Math.abs(v) >= 0.3);
      inner = `<div class="mh"><h2>${ag ? `${ag.months}か月のまとめ（〜${r.year}年${r.month}月）` : `${r.year}年${r.month}月の月次レポート`}</h2></div>
      <div class="mb">
        ${ag ? `<p style="margin-top:0">この期間の税引前利益の合計：${signed(ag.profit)}</p>` : ''}
        ${r.month === 12 ? (() => { const yr = s.history.filter(h => h.year === r.year); const prof = yr.reduce((a, h) => a + h.profit, 0); const v0 = yr.length ? yr[0].companyValue : 0; const v1 = E.companyValue(s); const ev = s.chronicle.filter(c => c.big && s.turn - c.turn < 12 && (c.gen || 1) === (s.generation || 1)); return `<div class="yearend"><div class="yy">${r.year}年をふりかえって</div><div class="row" style="justify-content:center;gap:22px"><span>年間の利益 <b>${signed(prof)}</b></span><span>会社の価値 <b>${esc(fmt(v1))}</b>（${v1 >= v0 ? '▲' : '▼'}${esc(fmt(Math.abs(v1 - v0)))}）</span></div>${ev.length ? `<ul>${ev.slice(-4).map(c => `<li>${esc(c.text)}</li>`).join('')}</ul>` : ''}<div class="ny">謹賀新年　${r.year + 1}年</div></div>`; })() : ''}
        <div class="scroll"><table><thead><tr><th>事業</th><th>拠点</th><th>売上</th><th>利益</th><th></th></tr></thead><tbody>
        ${r.biz.map(b => `<tr><td>${esc(b.name)}</td><td>${b.sites}</td><td>${esc(fmt(b.rev))}</td><td class="${b.profit < 0 ? 'neg' : 'pos'}">${esc(fmt(b.profit))}</td><td>${arrow(b.profit, b.prev)}</td></tr>`).join('')}
        ${r.staffPay ? `<tr><td>部下の給与</td><td></td><td></td><td class="neg">-${esc(fmt(r.staffPay))}</td><td></td></tr>` : ''}
        <tr><td>借入の利息</td><td></td><td></td><td class="neg">-${esc(fmt(r.interest))}</td><td></td></tr>
        <tr><td><b>税引前利益</b></td><td></td><td></td><td><b class="${r.profit < 0 ? 'neg' : 'pos'}">${esc(fmt(r.profit))}</b></td><td></td></tr>
        <tr><td>法人税・役員報酬</td><td></td><td></td><td class="neg">-${esc(fmt(r.tax + r.salary))}</td><td></td></tr>
        <tr><td><b>会社の現金</b></td><td></td><td></td><td><b class="${r.companyCash < 0 ? 'neg' : ''}">${esc(fmt(r.companyCash))}</b></td><td></td></tr>
        </tbody></table></div>
        <p style="margin:12px 0 4px"><b>評判の変化</b></p>${rd.length ? `<div class="row">${rd.map(([k, v]) => `<span class="tag" style="color:${repColor(v)}">${E.REP_NAMES[k]} ${v > 0 ? '+' : ''}${v.toFixed(1)}</span>`).join('')}</div>` : '<small class="sub">大きな変化なし</small>'}
        <p style="margin:12px 0 4px"><b>ニュース</b></p>
        <ul class="news">${[...(ag ? ag.autoEvents.map(e => `<b>${esc(e.title)}</b>（${esc(e.choice)}）：${esc(e.text)}`) : []), ...r.eventResults.map(e => `<b>${esc(e.title)}</b>：${esc(e.text)}`), ...(ag ? ag.news : r.news).map(esc)].slice(0, 14).map(x => `<li>${x}</li>`).join('') || '<li class="sub">静かなひと月だった。</li>'}</ul>
        ${s.warning ? `<div class="banner warn" style="margin-top:12px"><b>資金繰り注意</b>${esc(s.warning)}</div>` : ''}
        ${s.player.stress >= 70 ? `<div class="banner danger" style="margin-top:12px"><b>ストレス危険域</b>休まないと倒れるかもしれない。</div>` : ''}
      </div><div class="mf">${btn('閉じる', 'closeReport', {}, { cls: 'primary' })}</div>`;
    } else if (m.type === 'crisis') {
      const need = -s.company.cash;
      inner = `<div class="mh"><h2 class="neg">資金ショート</h2></div><div class="mb">
        <p style="margin-top:0">会社の現金が <b class="neg">${esc(fmt(s.company.cash))}</b> になった。取引先への支払いが止まる前に、手を打たなければならない。</p>
        <div class="stack">
          ${btn(`個人資産を会社に入れる<span class="cost">個人の現金 ${esc(fmt(s.personal.cash))}</span>`, 'crisisAct', { fn: 'inject', p1: Math.min(s.personal.cash, need + 100000) }, { disabled: s.personal.cash <= 0 })}
          ${btn(`高金利の短期借入（月2%）<span class="cost">${esc(fmt(Math.min(E.shortLoanLimit(s), need + 1000000)))}を借りる</span>`, 'crisisAct', { fn: 'shortLoan', p1: Math.min(E.shortLoanLimit(s), Math.ceil((need + 1000000) / 100000) * 100000) }, { disabled: E.shortLoanLimit(s) <= 0 })}
          ${btn('知人に頭を下げる（無利子）', 'crisisAct', { fn: 'friendLoan' }, { disabled: s.turn - s.friendLoanTurn < C.FRIEND_LOAN_COOLDOWN })}
          ${s.businesses.length > 1 ? s.businesses.map(b => btn(`「${esc(b.name)}」を売却する<span class="cost">およそ${esc(fmt(E.bizValue(s, b) * 0.9))}</span>`, 'crisisAct', { fn: 'sellBusiness', p1: b.id })).join('') : ''}
          ${btn('破産を受け入れる', 'confirmBankrupt', {}, { cls: 'accent' })}
        </div></div><div class="mf">${btn('あとで（事業の画面で手を打つ）', 'closeModal', {}, { cls: 'ghost' })}</div>`;
    } else if (m.type === 'bankrupt') {
      const a = m.analysis; cls = 'wide';
      inner = `<div class="mh"><h2>破産 ― 何が悪かったのか</h2></div><div class="mb">
        <p style="margin-top:0">${a.year}年${a.month}月、${a.age}歳。会社はすべて人手に渡った。だが、ゲームオーバーではない。</p>
        <div class="panel tight" style="margin-bottom:12px"><b>原因の分析</b><ul class="news">${a.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>
        ${a.perBiz.length ? `<div class="scroll"><table><thead><tr><th>事業</th><th>いちばん良かった月</th><th>悪化し始めた月</th><th>最後の月の利益</th><th>主な原因</th></tr></thead><tbody>${a.perBiz.map(p => `<tr><td>${esc(p.name)}</td><td>${esc(p.peak)}</td><td>${esc(p.worsen)}</td><td class="${p.endProfit < 0 ? 'neg' : ''}">${esc(fmt(p.endProfit))}</td><td>${p.endProfit >= 0 ? '<span class="sub">黒字だった</span>' : esc(p.cause)}</td></tr>`).join('')}</tbody></table></div>` : ''}
        ${a.cashSeries.length > 1 ? `<p style="margin:12px 0 4px"><b>会社の現金（直近3年）</b></p>${miniLine(a.cashSeries)}` : ''}
        <h3 style="margin-top:16px">どん底からの再起</h3><p class="sub" style="margin-top:4px">ワンルームに戻り、手元にはわずかな現金だけ。それでも、あなたを覚えている人はいる。もう一度、小さな商売から始めよう。</p>
        <div class="grid3">${Object.values(NA.INDUSTRIES).filter(i => i.starter).map(I => `<button class="pick ${U.restartPick === I.id ? 'on' : ''}" data-a="restartPick" data-v="${I.id}"><h3>${badge(I)} ${esc(I.short)}</h3><small>${esc(I.feel)}</small></button>`).join('')}</div>
        <div style="margin-top:10px">${seg(LOCS.map(l => [l, C.LOCATIONS[l].name]), U.restartLoc || 'residential', 'restartLoc')}</div>
      </div><div class="mf">${btn('もう一度、始める', 'restart', {}, { cls: 'primary', disabled: !U.restartPick })}</div>`;
    } else if (m.type === 'confirm') {
      inner = `<div class="mh"><h2>${esc(m.title)}</h2></div><div class="mb"><p>${esc(m.text)}</p></div><div class="mf">${btn('やめる', 'closeModal', {}, { cls: 'ghost' })}${btn(esc(m.ok || 'はい'), 'confirmOk', {}, { cls: m.danger ? 'accent' : 'primary' })}</div>`;
    } else if (m.type === 'export') {
      inner = `<div class="mh"><h2>セーブデータの書き出し</h2></div><div class="mb"><p class="sub" style="margin-top:0">下のテキストを丸ごとコピーして保管してください。読み込みの画面に貼り付けると再開できます。</p><textarea id="export-text" rows="8" readonly>${esc(m.text)}</textarea></div>
      <div class="mf">${btn('ファイルとして保存', 'downloadExport', {}, { cls: 'ghost' })}${btn('コピー', 'copyExport', {}, { cls: 'primary' })}${btn('閉じる', 'closeModal')}</div>`;
    } else if (m.type === 'import') {
      inner = `<div class="mh"><h2>セーブデータの読み込み</h2></div><div class="mb"><p class="sub" style="margin-top:0">書き出したテキストを貼り付けるか、保存したファイルを選んでください。</p><textarea id="import-text" rows="8" placeholder="ここに貼り付け"></textarea><p><input type="file" id="import-file" accept=".json,.txt,application/json,text/plain"></p></div>
      <div class="mf">${btn('閉じる', 'closeModal', {}, { cls: 'ghost' })}${btn('読み込む', 'applyImport', {}, { cls: 'primary' })}</div>`;
    } else if (m.type === 'gallery') {
      cls = 'wide'; const seen = NA.s4.seen();
      inner = `<div class="mh"><h2>エンディング図鑑（${seen.filter(id => NA.ENDINGS[id]).length}／${Object.keys(NA.ENDINGS).length}）</h2></div><div class="mb"><div class="cards gallery">${Object.entries(NA.ENDINGS).map(([id, ED]) => { const got = seen.includes(id); return `<div class="panel tight ${got ? 'owned' : ''} ${ED.hidden ? 'hid' : ''}"><small class="sub">${ED.hidden ? '隠しエンディング' : 'エンディング'}</small><br><b>${got || !ED.hidden ? `『${esc(ED.title)}』` : '『？？？』'}</b><br><small class="sub">${got ? esc(ED.text) : ED.hidden ? `ヒント：${esc(ED.hint)}` : 'まだ見ていない'}</small></div>`; }).join('')}</div>
        <p class="sub" style="font-size:12px">見たエンディングはこの端末に記録される。</p></div><div class="mf">${btn('閉じる', 'closeModal', {}, { cls: 'primary' })}</div>`;
    } else if (m.type === 'help') {
      cls = 'wide';
      inner = `<div class="mh"><h2>遊び方</h2></div><div class="mb" style="line-height:1.8">
        <p style="margin-top:0"><b>1か月＝1ターン。</b>判断をしたら「次の月へ」。月末に損益が集計され、出来事が起き、月次レポートが届きます。</p>
        <p><b>事業：</b>拠点を増やす（立地で家賃と客数が違う）、価格帯と給与水準、品質への投資、広告、業界ごとの特別な行動。品質は視察しないと少しずつ下がるので、乗り物を良くして視察できる数を増やしましょう。</p>
        <p><b>お金は2つの財布：</b>会社の現金と、個人の現金。役員報酬で会社から個人へ移します。住まい・乗り物・寄付・学びは個人のお金で買います。どちらに回すかが序盤の悩みどころ。</p>
        <p><b>評判4種と世間の目：</b>庶民は客数、富裕層は高級路線とホテル、業界内は仕入れと融資、政界は許認可と補助金に効きます。派手に使うと世間の目が上がり、報道が大きくなります。</p>
        <p><b>体と心：</b>事業や拠点が増えるほど仕事量が重くなり、ストレスがたまります。ストレスが高いと判断ミスや病気、健康が尽きると一代が終わります。休暇、別荘、内装で回復を。</p>
        <p><b>ピンチ：</b>現金が尽きそうになると警告が出ます。マイナスになったら、個人資産の投入・借入・事業の売却で切り抜けるか、破産して「どん底からの再起」へ。</p>
        <p><b>人材と人脈：</b>部下を雇って事業の責任者にすると、視察しなくても品質を保ち、任せた仕事の分だけあなたが楽になります。出会った人物は人脈カードになり、好感度を使って頼みごとができます。</p>
        <p><b>家族：</b>出会い・結婚・子育て。働きすぎると家族の絆が離れていきます。子どもは15歳で性格が決まり、22歳から会社に入れられます。後継者を指名しておくと、人生の点数に効きます。</p>
        <p><b>コレクション・財団・社交クラブ：</b>オークションで美術品や競走馬を集め、財団を作って助成を続け、クラブで縁を広げる。どれも「何を遺したか」に数えられます。名誉の画面で、いまの点数と取れる名誉を確かめられます。</p>
        <p><b>終わり方：</b>60歳から引退でき、健康しだいで寿命が来ます。資産額ではなく「何を遺したか」で点数とエンディングが決まります。</p>
        <p class="sub">「月送り」を3か月や1年にすると、重要な出来事や資金の警告が出たところで自動的に止まります。</p></div>
        <div class="mf">${btn('わかった', 'closeModal', {}, { cls: 'primary' })}</div>`;
    }
    const anim = U._anim ? ' anim' : ''; U._anim = false;
    return `<div class="modal-bg${anim}" role="dialog" aria-modal="true"><div class="modal ${cls}">${inner}</div></div>`;
  }

  function miniLine(vals) {
    const W = 600, H = 80; const mx = Math.max(...vals, 1), mn = Math.min(...vals, 0);
    const Y = v => 6 + (H - 12) * (1 - (v - mn) / (mx - mn || 1));
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:80px" preserveAspectRatio="none"><line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="currentColor" opacity=".3"/><polyline fill="none" stroke="var(--neg)" stroke-width="2" vector-effect="non-scaling-stroke" points="${vals.map((v, i) => `${(i / (vals.length - 1) * W).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/></svg>`;
  }

  // ---------------- 月の進行 ----------------
  function nextMonth() {
    const s = U.s;
    if (s.ended) { U.screen = 'ending'; return render(); }
    if (s.pending.length) { U.afterEvents = null; return openEvent(); }
    if (s.crisis) return openModal({ type: 'crisis' });
    const months = U.auto || 1;
    const agg = { months: 0, profit: 0, news: [], autoEvents: [] };
    const hadWarning = !!s.warning;
    for (let i = 0; i < months; i++) {
      E.endMonth(s); agg.months++; agg.profit += s.lastReport.profit;
      for (const n of s.lastReport.news) agg.news.push(`${s.lastReport.year}年${s.lastReport.month}月：${n}`);
      if (months > 1) while (s.pending.length && !s.pending[0].major) agg.autoEvents.push(E.resolveEvent(s, E.autoChoice(s, s.pending[0])));
      if (s.ended || s.crisis || s.pending.length || (!hadWarning && s.warning) || s.player.stress >= 75) break;
    }
    NA.save.write('auto', s);
    U.reportAgg = months > 1 ? agg : null;
    if (s.pending.length) { U.afterEvents = 'report'; openEvent(); }
    else openModal({ type: 'report' });
  }

  function openEvent() { openModal({ type: 'event', pend: U.s.pending[0], result: null }); }
  function openModal(m) { U.modal = m; U._focusModal = true; U._anim = true; render(); }
  function closeModal() { U.modal = null; render(); }

  function afterReport() {
    const s = U.s; U.modal = null;
    if (s.ended) { NA.save.write('auto', s); U.screen = 'ending'; window.scrollTo(0, 0); return render(); }
    if (s.crisis) return openModal({ type: 'crisis' });
    render();
  }

  function checkCrisisResolved() {
    const s = U.s;
    if (s.company.cash >= 0) { s.crisis = false; U.modal = null; toast('なんとか資金ショートを切り抜けた'); }
    render();
  }

  // ---------------- 操作 ----------------
  const num = v => (v != null && v !== '' && !isNaN(+v) ? +v : v);
  let confirmFn = null;
  function confirm(title, text, fn, opt = {}) { confirmFn = fn; openModal({ type: 'confirm', title, text, ...opt }); }

  const H = {
    newGame() { U.screen = 'create'; U.modal = null; render(); },
    openGallery() { U.modal = { type: 'gallery' }; render(); },
    confirmSucceed() { const h = NA.s4.heirOf(U.s); confirm('次の代へ', `${U.s.player.sei} ${h.mei}が会社を継ぎます。相続税を払い、新しい社長として続きを遊びます。`, () => { const r = A.succeed(U.s); U.modal = null; U.screen = 'game'; U.view = 'dash'; NA.save.write('auto', U.s); render(); window.scrollTo(0, 0); toast(r.msg, !r.ok); if (U.s.pending.length) { U._anim = true; U.modal = { type: 'event', pend: U.s.pending[0] }; render(); } }, { ok: '継がせる' }); },
    toTitle() { U.screen = 'title'; U.modal = null; U.s = null; render(); },
    confirmTitle() { confirm('タイトルへ戻る', 'オートセーブまでの内容は残ります。戻りますか？', () => H.toTitle()); },
    createPick(d) { U.create[d.k] = d.v; render(); },
    startGame() {
      const c = U.create;
      const sei = (c.sei || '').trim() || '日向', mei = (c.mei || '').trim() || '陽介';
      U.s = E.newGame({ sei, mei, starter: c.starter, location: c.location, talent: c.talent });
      U.screen = 'game'; U.view = 'city'; U.bizId = null; U.citySel = null; NA.citymap.refit();
      NA.save.write('auto', U.s);
      openModal({ type: 'help' });
    },
    loadSlot(d) {
      const s = NA.save.load(d.slot); if (!s) return toast('読み込めませんでした', true);
      U.s = s; U.modal = null; U.screen = s.ended ? 'ending' : 'game'; U.view = 'city'; U.citySel = null; NA.citymap.refit();
      if (s.needRestart) { U.restartPick = null; openModal({ type: 'bankrupt', analysis: s.bankruptcies[s.bankruptcies.length - 1] }); return; }
      render(); toast('読み込みました');
    },
    saveSlot(d) { toast(NA.save.write(d.slot, U.s) ? `スロット${d.slot}に保存しました` : '保存できませんでした', false); render(); },
    nav(d) { U.view = d.v; U.modal = null; render(); window.scrollTo(0, 0); },
    selBiz(d) { U.bizId = +d.id; U.view = 'biz'; render(); window.scrollTo(0, 0); },
    next() { nextMonth(); },
    do(d) { const fn = A[d.fn]; if (!fn) return; const args = [d.p1, d.p2, d.p3, d.p4].filter(x => x !== undefined).map(num); run(fn(U.s, ...args)); },
    setPrice(d) { run(A.setPrice(U.s, +d.id, d.v)); },
    setWage(d) { run(A.setWage(U.s, +d.id, d.v)); },
    bulkWage(d) { run(A.bulkWage(U.s, d.v)); },
    bulkPrice(d) { run(A.bulkPrice(U.s, d.v)); },
    inspectAll() {
      let n = 0; for (const b of U.s.businesses) { const r = A.inspect(U.s, b.id); if (r.ok) n++; }
      toast(n ? `${n}つの事業を視察した` : '視察ポイントが足りない', !n); render();
    },
    closeSite(d) { const b = U.s.businesses.find(x => x.id === +d.id); const st = b.sites[+d.i]; confirm('拠点を閉める', `${C.LOCATIONS[st.loc].name}の${NA.INDUSTRIES[b.industry].siteWord}を閉めますか？ 出店費の一部（ビルやホテルは売却額）が戻ります。`, () => run(A.closeSite(U.s, +d.id, +d.i)), { danger: true, ok: '閉める' }); },
    confirmSell(d) { const b = U.s.businesses.find(x => x.id === +d.id); confirm('事業を売却する', `「${b.name}」をおよそ${fmt(E.bizValue(U.s, b) * 0.9)}で売却しますか？ 取り消せません。`, () => { run(A.sellBusiness(U.s, +d.id)); U.bizId = null; }, { danger: true, ok: '売却する' }); },
    entryLoc(d) { U.entryLoc[d.ind] = d.v; render(); },
    learnStat(d) { U.learnStat = d.v; render(); },
    shopTab(d) { U.shopTab = d.v; render(); },
    fdTheme(d) { U.fdTheme = d.v; render(); },
    setEdu(d) { run(A.setEdu(U.s, +d.cid, d.v)); },
    wantKids(d) { run(A.setWantKids(U.s, d.v)); },
    confirmSellItem(d) { const it = U.s.collection.find(x => x.id === +d.id); confirm('オークションに出す', `「${it.name}」を${NA.COLLECT.HOUSE}に出品しますか？ 落札額は相場しだいで、手数料${NA.COLLECT.FEE * 100}%が引かれます。`, () => run(A.sellItem(U.s, +d.id)), { ok: '出品する' }); },
    confirmDonateItem(d) { const it = U.s.collection.find(x => x.id === +d.id); confirm('美術館に寄贈する', `「${it.name}」を灯浦市立美術館に寄贈しますか？ 手元からはなくなりますが、寄付として数えられ、富裕層・文化界の評判が上がります。`, () => run(A.donateItem(U.s, +d.id)), { ok: '寄贈する' }); },
    shopGo(d) { U.shopTab = d.tab; U.view = 'shop'; render(); window.scrollTo(0, 0); },
    confirmHome(d) {
      const h = E.homeById(d.id); const price = Math.round(h.price * U.s.economy.land / 10000) * 10000;
      const msg = h.rent ? `${h.name}に引っ越しますか？ 家賃は月${fmt(h.rent)}です。${U.s.personal.homeValue ? `今の家は${fmt(U.s.personal.homeValue)}で売れます。` : ''}` : `${h.name}を${fmt(price)}で買いますか？${h.kind === 'main' && U.s.personal.homeValue ? `（今の家は${fmt(U.s.personal.homeValue)}で売ります）` : ''}`;
      confirm(h.name, msg, () => run(A.buyHome(U.s, d.id)), { ok: h.rent ? '引っ越す' : '買う' });
    },
    confirmSellVilla(d) { const h = E.homeById(d.id); confirm('別荘を手放す', `${h.name}を${fmt(U.s.personal.villaValues[d.id] || 0)}で手放しますか？`, () => run(A.sellVilla(U.s, d.id)), { danger: true, ok: '手放す' }); },
    confirmDonate(d) {
      const D = NA.DONATIONS.find(x => x.id === d.id);
      confirm('寄付する', `${D.org}に${fmt(+d.amt)}を寄付しますか？（個人の現金から）`, () => { const r = A.donate(U.s, d.id, +d.amt); run(r); if (U.s.pending.length) { U.afterEvents = null; openEvent(); } }, { ok: '寄付する' });
    },
    confirmRetire() { confirm('引退する', '経営の第一線を退き、一代記を締めくくりますか？ これで人生の振り返りに進みます。', () => { A.retire(U.s); NA.save.write('auto', U.s); U.modal = null; U.screen = 'ending'; render(); window.scrollTo(0, 0); }, { danger: true, ok: '引退する' }); },
    confirmOk() { const f = confirmFn; confirmFn = null; U.modal = null; if (f) f(); else render(); },
    closeModal() { closeModal(); },
    choice(d) {
      const r = E.resolveEvent(U.s, +d.i);
      U.modal.result = r; render();
    },
    eventNext() {
      const s = U.s;
      if (s.pending.length) return openEvent();
      if (U.afterEvents === 'report') { U.afterEvents = null; NA.save.write('auto', s); return openModal({ type: 'report' }); }
      afterReport();
    },
    closeReport() { afterReport(); },
    openCrisis() { openModal({ type: 'crisis' }); },
    crisisAct(d) { const fn = A[d.fn]; const args = [d.p1].filter(x => x !== undefined).map(num); const r = fn(U.s, ...args); toast(r.msg, !r.ok); checkCrisisResolved(); },
    confirmBankrupt() { confirm('破産を受け入れる', '事業も家もすべて失います。ただし人生は続きます。本当に破産しますか？', () => { const a = E.declareBankruptcy(U.s); U.restartPick = null; U.restartLoc = 'residential'; NA.save.write('auto', U.s); openModal({ type: 'bankrupt', analysis: a }); }, { danger: true, ok: '破産する' }); },
    restartPick(d) { U.restartPick = d.v; render(); },
    restartLoc(d) { U.restartLoc = d.v; render(); },
    restart() { E.restart(U.s, U.restartPick, U.restartLoc || 'residential'); NA.save.write('auto', U.s); U.modal = null; U.view = 'city'; U.citySel = null; NA.citymap.refit(); U.bizId = null; render(); toast('もう一度、ここから'); },
    openExport() { openModal({ type: 'export', text: NA.save.exportText(U.s) }); },
    copyExport() {
      const t = document.getElementById('export-text');
      const done = () => toast('コピーしました');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(done, () => { t.select(); toast('選択しました。手動でコピーしてください'); });
      else { t.select(); toast('選択しました。手動でコピーしてください'); }
    },
    downloadExport() {
      try {
        const blob = new Blob([U.modal.text], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = `nariagari_${U.s.year}_${U.s.month}.json`; document.body.appendChild(a); a.click(); a.remove();
        toast('保存を試みました（できない環境ではコピーを使ってください）');
      } catch (e) { toast('この環境ではファイル保存できません。コピーを使ってください', true); }
    },
    openImport() { openModal({ type: 'import' }); },
    applyImport() {
      const t = document.getElementById('import-text').value.trim();
      if (!t) return toast('テキストが空です', true);
      try { U.s = NA.save.importText(t); U.screen = U.s.ended ? 'ending' : 'game'; U.view = 'city'; U.citySel = null; NA.citymap.refit(); U.modal = null; NA.save.write('auto', U.s); render(); toast('読み込みました'); }
      catch (e) { toast('読み込めませんでした：' + e.message, true); }
    },
    openHelp() { openModal({ type: 'help' }); },
    confirmFire(d) { const p = U.s.staff.find(x => x.id === +d.id); confirm('部下に辞めてもらう', `${p.sei} ${p.mei}に辞めてもらいますか？ 退職金として月給の${NA.STAFF.SEVERANCE_MONTHS}か月分（${fmt(p.salary * NA.STAFF.SEVERANCE_MONTHS)}）を払います。ほかの部下の忠誠も少し下がります。`, () => run(A.fire(U.s, +d.id)), { danger: true, ok: '辞めてもらう' }); },
    mapZoom(d) { NA.citymap.zoom(+d.f); },
    mapLayer(d) { NA.citymap.setLayer(d.v); U.mapLayer = d.v; render(); },
    mapMine() {
      const lots = U.s.businesses.flatMap(b => b.sites.map(x => x.lot)).filter(x => x != null);
      if (!lots.length) return;
      U._mine = ((U._mine || 0) + 1) % lots.length; U.citySel = { tile: lots[U._mine] }; NA.citymap.focus(lots[U._mine]); render();
    },
    mapClear() { U.citySel = null; render(); },
    mapGo(d) { U.citySel = { tile: +d.tile }; NA.citymap.focus(+d.tile); U.view = 'city'; render(); },
    shareInd(d) { U.shareInd = d.v; render(); },
  };

  // ---------------- イベントの受け口 ----------------
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
    const f = H[el.dataset.a]; if (f) { e.preventDefault(); f(el.dataset, el); }
  });
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-a]')) { e.preventDefault(); e.target.click(); }
    if (e.key === 'Escape' && U.modal && ['confirm', 'export', 'import', 'help'].includes(U.modal.type)) closeModal();
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'in-sei') U.create.sei = e.target.value;
    if (e.target.id === 'in-mei') U.create.mei = e.target.value;
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'auto-sel') { U.auto = +e.target.value; render(); }
    if (e.target.id === 'salary-sel') run(A.setSalary(U.s, +e.target.value));
    if (e.target.classList.contains('assign-sel')) run(A.assign(U.s, +e.target.dataset.id, +e.target.value));
    if (e.target.classList.contains('assign-biz') && e.target.value) run(A.assign(U.s, +e.target.value, +e.target.dataset.biz));
    if (e.target.id === 'import-file') {
      const f = e.target.files[0]; if (!f) return;
      const rd = new FileReader(); rd.onload = () => { document.getElementById('import-text').value = rd.result; }; rd.readAsText(f);
    }
  });

  U.render = render;
  render();
})();
