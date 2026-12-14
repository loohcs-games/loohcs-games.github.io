// ===== 画面：上の帯・左のボタン・右の札・下の行き先・パネル・タイトル・チュートリアル =====
function uiBlocking() {
  return !G || G.over || !$('#modal').classList.contains('hidden') || !!UI.panel || !!UI.building || !$('#title').classList.contains('hidden');
}
function traitDeltas() {
  const p = G.p, t = p.traits || [], pv = p._prev;
  if (pv) {
    const df = p.fame - pv.fame; if (df > 0 && t.includes('ambitious')) p.fame += df * 0.2;
    const ds = p.susp - pv.susp; if (ds > 0 && t.includes('cautious')) p.susp -= ds * 0.25;
    const dm = p.money - pv.money; if (dm > 0 && t.includes('merchant')) p.money += dm * 0.2;
    const dh = p.health - pv.health; if (dh < 0 && t.includes('robust')) p.health -= dh * 0.3;
    if (t.includes('diligent') && pv.g) p.research.forEach((r, i) => { const a = r.g1 - pv.g[i][0], b = r.g2 - pv.g[i][1]; if (a > 0) r.g1 += a * 0.15; if (b > 0) r.g2 += b * 0.15; });
  }
  p._prev = { fame: p.fame, susp: p.susp, money: p.money, health: p.health, g: p.research.map(r => [r.g1, r.g2]) };
}
const _debate = debate;
debate = function (opp, label, onEnd, bonus = 0) { return _debate(opp, label, onEnd, bonus + (G && (G.p.traits || []).includes('sharp') ? 8 : 0)); };
function clampAll() {
  const p = G.p; traitDeltas(); p.church = clamp(p.church, -100, 100); p.susp = clamp(p.susp, 0, 100); p.health = clamp(p.health, -100, 100); p.money = Math.max(0, p.money);
  NPCS.forEach(d => { N(d.id).aff = clamp(N(d.id).aff, 0, 100); });
  G.reform = clamp(G.reform, 0, 100);
}
function signed(v) { v = Math.round(v); return v > 0 ? '+' + v : '' + v; }
function nearestCity() { const p = G.p; let best = null, bd = 1e9; visibleCities().forEach(id => { const c = CITIES[id]; const d = Math.hypot(c.lon - p.lon, c.lat - p.lat); if (d < bd) { bd = d; best = id; } }); return best; }
const SEASON_JP = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
const ICO = k => `<img class="ico" src="${iconURL(k)}" alt="">`;

// ---------- 目標 ----------
function fameTitle(f) { return f >= 800 ? '時代の碩学' : f >= 500 ? 'ヨーロッパに名高い学者' : f >= 250 ? '名の通った学者' : f >= 100 ? '町で知られた学者' : f >= 30 ? '駆け出しの学者' : '無名の学徒'; }
function anyInq() { return Object.keys(G.flags).some(k => k.startsWith('inq_')); }
function GOALS() {
  const p = G.p, gp = totalPub();
  const start = [
    { t: '住まいの机で「講読」をしてみる', ok: () => p.research.some(r => r.g1 > 0 || r.found > 0), go: { inn: true }, h: '住まい（借り部屋）に入ると机がある。「講読」は古い本を読むこと。研究の第一歩だ。' },
    { t: '町の人物に話しかける', ok: () => !!G.flags.talked, go: { npc: true }, h: '名札の付いた人は史実の人物。近づいてEキーかクリックで話せる。' },
    { t: '研究で最初の発見をする', ok: () => totalFound() >= 1, go: { inn: true }, h: '書斎で「講読」と「討論」を続け、ゲージが両方100になったら「註解を書く」。' },
    { t: '大学で論文を発表する', ok: () => gp >= 1, go: { cmd: 'submit' }, h: '発見は、大学のある町で「論文を提出する」と発表になる。先に発表されると価値が下がる。' },
  ];
  const R = {
    harmony: [
      { t: '教会との関係を30まで上げる', ok: () => p.church >= 30, go: { cmd: 'pilgrim' }, h: '教会で巡礼・献金をしたり、教会寄りの論文を出すと上がる。' },
      { t: '論文を5本発表する', ok: () => gp >= 5, go: { inn: true }, h: '研究 → 発見 → 大学で提出、のくり返し。' },
      { t: '名声を300にする', ok: () => p.fame >= 300, go: { cmd: 'teach' }, h: '論文・講義・討論会で名声が上がる。' },
      { t: '論文を12本発表する', ok: () => gp >= 12, go: { inn: true }, h: 'いろいろなテーマで発見しよう。書斎の≪≫でテーマを変えられる。' },
      { t: '名声700・教会50・論文20をそろえる', ok: () => p.fame >= 700 && p.church >= 50 && gp >= 20, go: { inn: true }, h: '「大全」を献呈するための条件。' },
      { t: 'ローマで「大全」を献呈する', ok: () => false, go: { city: 'rome', cmd: 'summa' }, h: 'ローマのサン・ピエトロ大聖堂で献呈すれば、調和派の勝利。' },
    ],
    separate: [
      { t: '護衛を雇う', ok: () => p.guards.length > 0, go: { cmd: 'hire_merc' }, h: '分離派は教会に命を狙われる。ボローニャやロンドンで傭兵を雇える。' },
      { t: '王か皇帝の庇護を受ける', ok: () => !!p.patron, go: { cmd: 'audience_empire' }, h: '宮廷で謁見し、庇護をお願いする。守りが固くなり、年金ももらえる。' },
      { t: '論文を8本発表する', ok: () => gp >= 8, go: { inn: true }, h: '論文を出すほど教会ににらまれる。嫌疑が上がりすぎたら告解も。' },
      { t: '名声を500にする', ok: () => p.fame >= 500, go: { cmd: 'teach' }, h: '論文・講義・討論会で名声が上がる。' },
      { t: 'ヨーロッパの理性度を60以上にする', ok: () => globalReason() >= 60, go: { cmd: 'print' }, h: '論文や講義で町の理性度が上がる。印刷術が出てくれば一気に広まる。' },
      { t: 'ルターと親しくなり、宗教改革を起こす', ok: () => false, go: { city: 'wittenberg', cmd: 'reform' }, h: 'ルターとの友好度90で「宗教改革を進言する」。成功すれば分離派の勝利。' },
    ],
    church: [
      { t: '町で説教をする', ok: () => p.merit >= 3, go: { inn: true }, h: '住まいの机から「説教する」。町の理性度が下がり、功績がたまる。' },
      { t: '町の人物に話しかける', ok: () => !!G.flags.talked, go: { npc: true }, h: '名札の付いた人は史実の人物。近づいてEキーかクリックで話せる。' },
      { t: '司祭に昇進する', ok: () => p.rank >= 1, go: { city: 'avignon', cmd: 'promote' }, h: `功績${RANK_MERIT[1]}でアヴィニョンの教皇宮殿へ。「昇進を願い出る」。` },
      { t: '司教になる', ok: () => p.rank >= 2, go: { city: 'avignon', cmd: 'promote' }, h: `功績${RANK_MERIT[2]}が必要。` },
      { t: '異端審問をおこなう', ok: () => anyInq(), go: { npc: true }, h: '司祭になると、哲学者を異端審問にかけられる。' },
      { t: '枢機卿になる', ok: () => p.rank >= 4, go: { city: 'avignon', cmd: 'promote' }, h: `功績${RANK_MERIT[4]}が必要。` },
      { t: '教皇に即位する', ok: () => p.rank >= 5, go: { city: 'avignon', cmd: 'promote' }, h: '教皇の座が空いたとき、枢機卿の中から選ばれる。' },
      { t: 'ヨーロッパの理性度を25以下にする', ok: () => globalReason() <= 25, go: { inn: true }, h: '説教・禁書・異端審問で理性度を下げる。宗教改革は起こさせないこと。' },
    ],
  };
  return p.route === 'church' ? R.church : [...start, ...R[p.route]];
}
function curGoal() { const L = GOALS(); const i = L.findIndex(g => !g.ok()); return { L, i: i < 0 ? L.length - 1 : i }; }
function cityHasCmd(id, cmd) { return CITIES[id].buildings.some(b => b.cmds.includes(cmd)); }
function nearestCityWith(cmd) { const p = G.p; let best = null, bd = 1e9; visibleCities().forEach(id => { if (!cityHasCmd(id, cmd)) return; const c = CITIES[id], d = Math.hypot(c.lon - p.lon, (c.lat - p.lat) * 1.4); if (d < bd) { bd = d; best = id; } }); return best; }
function travelTo(id) {
  if (!id) return;
  if (G.p.inTown && G.p.city === id) return;
  closeAllUI();
  if (G.p.inTown) exitTown();
  const c = cityPos(id); ENG.target = { x: c.x, y: c.y + 2, city: id };
  toast(`${CITIES[id].name}へ向かう（地図を歩いていく）`);
}
function goGoal(g) {
  const p = G.p, go = g.go || {};
  closeAllUI();
  let city = go.city || (go.cmd && !(p.inTown && cityHasCmd(p.city, go.cmd)) ? nearestCityWith(go.cmd) : null);
  if (city && !(p.inTown && p.city === city)) return travelTo(city);
  if (!p.inTown) { const c = nearestCity(); return travelTo(c); }
  if (go.inn) return goToBuilding('inn');
  if (go.cmd) { const b = CITIES[p.city].buildings.find(b => b.cmds.includes(go.cmd)); if (b) return goToBuilding(b.id); }
  if (go.npc) { const T = ensureTown(), n = T && T.npcs[0]; if (n) return goToNpc(n.id); return toast('この町には話せる人物がいないようだ。ほかの町へ行こう。'); }
  toast('この町でできることを探そう。');
}
function closeAllUI() { UI.panel = null; UI.building = null; render(); }

// ---------- HUD ----------
function render() {
  if (!G) return;
  clampAll(); renderHUD(); renderPanel();
}
function renderHUD() {
  const p = G.p, gr = globalReason(), m = monthIdx(), yr = START_YEAR + Math.floor(m / 12);
  const place = p.inTown ? CITIES[p.city].name + (ENG.inside ? '・' + ENG.inside.B.b.name.replace(/（.*?）/g, '') : '') : (ENG.sea ? '海の上' : '街道') + '・' + CITIES[nearestCity()].name + '付近';
  const { L, i } = curGoal(), g = L[i];
  const bar = (v, max, cls = '') => `<div class="cbar ${cls}"><i style="width:${clamp(v / max * 100, 0, 100)}%"></i></div>`;
  const stat = (n, k) => `<div class="sg"><span>${n}</span><b>${Math.round(p.stats[k])}</b></div>`;
  $('#hud').innerHTML = `
  <div class="topbar">
    <div class="tb-date"><b>${m % 12 + 1}月</b><span>第${weekIdx() + 1}週・<em class="tod tod${todIdx()}">${TOD[todIdx()]}</em></span><small>${yr}年・${SEASON_JP[seasonOf()]}（${yearIdx() + 1}年目）</small></div>
    <div class="tb-place">${ICO(p.inTown ? 'home' : 'map')}<b>${place}</b></div>
    <div class="tb-money"><i class="coin"></i><b>${Math.round(p.money)}</b><small>フローリン</small></div>
  </div>
  <div class="goalpill" data-act="goals"><span class="gl">次の目標 <b>${i + 1}</b>/${L.length}</span><span class="gtw"><span class="gt">${g.t}</span>${(() => { const sb = typeof goalSub === 'function' ? goalSub(g) : ''; return sb ? `<span class="gs">▶ ${sb}</span>` : ''; })()}</span><button class="q" data-act="goalhelp">？</button><button class="go" data-act="goalgo">行く</button></div>
  <div class="leftcol">${[['lab', '研究', 'lab', 'R'], ['topics', 'テーマ', 'library', 'T'], ['papers', '論文', 'papers', 'L'], ['people', '人物', 'people', 'P'], ['status', '能力', 'status', 'I'], ['safety', '身の安全', 'safety', 'K'], ['goals', '目標', 'goal', 'G']].map(([k, n, ic, h]) => `<button class="lc ${UI.panel === k ? 'on' : ''}" data-act="panel:${k}">${ICO(ic)}<span>${n}</span><kbd>${h}</kbd></button>`).join('')}</div>
  <div class="rightcol">
    <div class="card"><div class="ch"><span>健康</span><b class="${p.health < 40 ? 'bad' : ''}">${Math.round(p.health)}</b></div>${bar(p.health, 100, p.health < 40 ? 'red' : 'green')}</div>
    <div class="card"><div class="ch"><span>名声</span><b>${Math.round(p.fame)}</b></div><div class="ctitle">${isCleric() ? RANKS[p.rank] : fameTitle(p.fame)}</div></div>
    ${isCleric() ? `<div class="card"><div class="ch"><span>功績</span><b>${Math.round(p.merit)}</b></div>${p.rank < 5 ? bar(p.merit - RANK_MERIT[p.rank], (RANK_MERIT[p.rank + 1] || 700) - RANK_MERIT[p.rank], 'gold') + `<div class="cnote">次の位階「${RANKS[p.rank + 1]}」まで ${Math.max(0, Math.round(RANK_MERIT[p.rank + 1] - p.merit))}</div>` : ''}</div>`
      : `<div class="card"><div class="ch"><span>教会との関係</span><b class="${p.church < -30 ? 'bad' : p.church > 30 ? 'good' : ''}">${signed(p.church)}</b></div><div class="cbar mid"><i style="left:${(p.church + 100) / 2}%"></i></div>
        <div class="ch sm"><span>異端の嫌疑</span><b class="${p.susp >= 70 ? 'bad' : p.susp >= 40 ? 'warn' : ''}">${Math.round(p.susp)}</b></div>${bar(p.susp, 100, p.susp >= 70 ? 'red' : 'purple')}</div>`}
    <div class="card grid">${stat('論理', 'logic')}${stat('博識', 'auth')}${stat('観察', 'obs')}${stat('弁論', 'rhet')}${stat('信心', 'faith')}<div class="sg"><span>防衛</span><b>${defense()}</b></div></div>
    <div class="card"><div class="ch sm"><span>ヨーロッパの空気</span></div><div class="bal"><span>信仰</span><div><i style="left:${gr}%"></i></div><span>理性</span></div></div>
  </div>
  <div class="bottombar" id="chips"></div>
  <button class="logbtn" data-act="panel:log">${ICO('log')}<span>記録</span></button>
  <button class="menubtn" data-act="panel:system"><span>メニュー</span></button>`;
  HUDSIG = '';
  hudTick();
}
let HUDSIG = '';
function chipList() {
  const p = G.p, out = [];
  if (p.inTown && ENG.town && ENG.inside) {
    const I = ENG.inside;
    I.room.objs.filter(o => o.cmd).forEach((o, i) => out.push({ k: 'o:' + i, ic: o.cmd === 'study' ? 'lab' : I.B.type === 'inn' ? 'home' : ['univ', 'church', 'palace', 'castle', 'library', 'order', 'court'].includes(I.B.type) ? I.B.type : 'shop', t: CMD[o.cmd].label.replace(/（.*?）/g, '') }));
    I.room.people.filter(q => q.npc).forEach(q => out.push({ k: 'n:' + q.npc, npc: q.npc, t: D(q.npc).name }));
    out.push({ k: 'exit', ic: 'gate', t: '外に出る', cls: 'map' });
  } else if (p.inTown && ENG.town) {
    ENG.town.blds.filter(B => !B.house && !B.shop).forEach(B => out.push({ k: 'b:' + B.b.id, ic: B.type === 'inn' ? 'home' : B.type, t: B.b.name.replace(/（.*?）/g, '').replace(/宿屋「(.*)」/, '$1') }));
    out.push({ k: 'shops', ic: 'shop', t: 'お店' });
    ENG.town.npcs.filter(n => !npcInB(n)).map(n => ({ n, d: Math.hypot(n.x - ENG.pos.x, n.y - ENG.pos.y) })).sort((a, b) => a.d - b.d).slice(0, 3).forEach(({ n }) => out.push({ k: 'n:' + n.id, npc: n.id, t: D(n.id).name }));
    if (ENG.town.npcs.length > 3) out.push({ k: 'people', ic: 'people', t: `ほか${ENG.town.npcs.length - 3}人` });
    out.push({ k: 'gate', ic: 'map', t: '町を出る', cls: 'map' });
  } else {
    const here = ENG.pos;
    visibleCities().map(id => { const c = cityPos(id); return { id, d: Math.hypot(c.x - here.x, c.y - here.y) }; }).sort((a, b) => a.d - b.d).slice(0, 7)
      .forEach(({ id, d }) => out.push({ k: 'c:' + id, ic: CITIES[id].academy ? 'univ' : 'church', t: CITIES[id].name, n: d < 18 ? '入る' : '約' + Math.max(1, Math.round(d * (G.p.horse ? .72 : 1) / 240)) + '週' }));
  }
  return out;
}
function hudTick() {
  if (!G) return;
  const L = chipList(), sig = ENG.mode + '|' + L.map(c => c.k + (c.n || '')).join(',');
  if (sig === HUDSIG) return; HUDSIG = sig;
  const el = $('#chips'); if (!el) return;
  el.innerHTML = L.map(c => `<button class="bchip ${c.cls || ''}" data-act="go:${c.k}">${c.npc ? `<span class="pf">${portraitHTML(c.npc, 26, 26)}</span>` : ICO(c.ic)}<span>${c.t}</span>${c.n ? `<em>${c.n}</em>` : ''}</button>`).join('');
}
function hudAct(a) {
  if (!G || G.over) { if (a === 'panel:system' && G) togglePanel('system'); return; }
  if (!$('#modal').classList.contains('hidden')) return;
  if (a.startsWith('panel:')) return togglePanel(a.slice(6));
  if (a === 'goals') return togglePanel('goals');
  if (a === 'goalhelp') { const { L, i } = curGoal(); return showModal({ title: '次の目標', text: `${L[i].t}\n\n${L[i].h}${typeof goalSub === 'function' && goalSub(L[i]) ? '\n\nいまやること：' + goalSub(L[i]) : ''}`, choices: [{ label: '行く', fn: () => goGoal(L[i]) }, { label: '閉じる', cls: 'gray' }] }); }
  if (a === 'goalgo') { const { L, i } = curGoal(); return goGoal(L[i]); }
  if (a.startsWith('go:')) {
    const k = a.slice(3); closeAllUI();
    if (k === 'gate') return goToGate();
    if (k === 'exit') return ENG.inside && roomWalkTo(ENG.inside.room.exit.x + .5, ENG.inside.room.d - .5, () => leaveBuilding());
    if (k.startsWith('o:')) return roomGoToObj(+k.slice(2));
    if (k === 'shops') return showModal({ title: 'お店', text: 'どの店へ行く？（歩いて向かい、中に入る）', choices: ENG.town.blds.filter(B => B.shop).map(B => ({ label: `${B.b.name}　―　${B.b.desc}`, fn: () => goToBuilding(B.b.id) })).concat([{ label: 'やめる', cls: 'gray' }]) });
    if (k === 'people') { UI.pfilter = 'here'; return togglePanel('people'); }
    if (k.startsWith('b:')) return goToBuilding(k.slice(2));
    if (k.startsWith('n:')) return goToNpc(k.slice(2));
    if (k.startsWith('c:')) { const id = k.slice(2), c = cityPos(id); if (Math.hypot(c.x - ENG.pos.x, c.y - ENG.pos.y) < 18) return enterTown(id); ENG.target = { x: c.x, y: c.y + 2, city: id }; }
  }
}
$('#hud').addEventListener('click', e => { const t = e.target.closest('[data-act]'); if (!t) return; e.stopPropagation(); hudAct(t.dataset.act); });

function togglePanel(k) {
  if (!G || (G.over && k !== 'system')) return;
  if (UI.panel === k) { UI.panel = null; render(); return; }
  if ((k === 'lab' || k === 'topics') && !G.p.inTown) { toast('研究は町の宿屋（書斎）でできる。近くの町に入ろう。'); return; }
  UI.building = null; UI.panel = k; ENG.keys = {}; render();
}
function closePanel() { UI.panel = null; render(); }
function openBuilding(b) { UI.building = b; UI.panel = null; UI.wasBuilding = true; ENG.keys = {}; render(); }
function closeBuilding() { UI.building = null; render(); }
function openNpc(id) { G.flags.talked = true; UI.selNpc = id; UI.panel = 'npc'; UI.building = null; ENG.keys = {}; render(); }

function renderPanel() {
  const el = $('#panel');
  if (!UI.building && !UI.panel) { el.classList.add('hidden'); el.innerHTML = ''; return; }
  el.classList.remove('hidden');
  let h = '';
  if (UI.building) h += buildingHTML(UI.building);
  else {
    const T = { lab: [labPlace().name + ' ― 研究室', labHTML, 'lab'], topics: ['研究テーマ一覧', topicsHTML, 'library'], people: ['人物', peopleHTML, 'people'], papers: ['論文と発見', papersHTML, 'papers'], status: ['能力と勝利への道', statusHTML, 'status'], safety: ['身の安全', safetyHTML, 'safety'], goals: ['目標', goalsHTML, 'goal'], log: ['記録', logHTML, 'log'], system: ['メニュー', systemHTML, 'lab'], npc: ['人物', () => npcDetail(UI.selNpc), 'npc'] }[UI.panel];
    h += `<div class="winwrap"><div class="win ${UI.panel}"><div class="whead">${ICO(T[2])}<span>${T[0]}</span><button class="x" onclick="closePanel()">×</button></div><div class="wbody">${T[1]()}</div></div></div>`;
  }
  el.innerHTML = h;
  el.querySelectorAll('[data-cmd]').forEach(b => b.onclick = () => { if (G.over) return; FX.cmd = b.dataset.cmd; watchAct(); CMD[b.dataset.cmd].run(); });
  el.querySelectorAll('[data-npc]').forEach(b => b.onclick = () => openNpc(b.dataset.npc));
  el.querySelectorAll('[data-ncmd]').forEach(b => b.onclick = () => { const c = npcCmds(UI.selNpc)[+b.dataset.ncmd]; if (c && !c.disabled) { FX.cmd = 'npc:' + c.label.replace(/（.*?）/g, ''); watchAct(); c.fn(); render(); } });
  el.querySelectorAll('[data-gen]').forEach(b => b.onclick = () => genCmd(b.dataset.gen));
  el.querySelectorAll('[data-goal]').forEach(b => b.onclick = () => goGoal(GOALS()[+b.dataset.goal]));
}

// ---------- 建物 ----------
function buildingHTML(b) {
  const c = CITIES[G.p.city];
  const people = NPCS.filter(d => cityHere(d.id));
  return `<div class="winwrap"><div class="bwin">
    <div class="bscene">${sceneHTML(b.type)}<div class="bcity">${c.name}<span>${c.realm}・理性度 ${Math.round(G.reason[G.p.city])}</span></div></div>
    <div class="bbody"><h2>${ICO(b.type)}${b.name}</h2><p class="bdesc">${b.desc}</p>
      <div class="bcmds">${b.cmds.map(k => `<button class="btn wide" data-cmd="${k}">${CMD[k].label}${CMD[k].days ? `<span class="c">${durLabel(CMD[k].days)}</span>` : ''}</button>`).join('') || '<div class="small dim">ここでは特にすることはない。</div>'}</div>
      ${people.length ? `<div class="bpl">この町にいる人物</div><div class="bpeople">${people.map(d => `<div class="pchip" data-npc="${d.id}">${portraitHTML(d.id, 44, 50)}<span>${d.name}</span></div>`).join('')}</div>` : ''}
      <button class="btn gray wide" onclick="closeBuilding()" style="margin-top:12px">外に出る（Esc）</button></div>
  </div></div>`;
}

// ---------- 研究 ----------
const _doLectio = doLectio;
doLectio = function () { _doLectio(); if (G && G.tut) G.tut.lectio = true; };

// ---------- 人物 ----------
function peopleHTML() {
  const p = G.p;
  const filters = [['here', 'この町'], ['all', '全員'], ['harmony', '調和派'], ['separate', '分離派'], ['church', '教会'], ['reform', '改革派'], ['secular', '世俗'], ['knight', '騎士']];
  let list = NPCS.filter(d => joined(d.id));
  if (UI.pfilter === 'here') list = list.filter(d => p.inTown && N(d.id).city === p.city);
  else if (UI.pfilter !== 'all') list = list.filter(d => d.stance === UI.pfilter);
  return `<div class="pfilter">${filters.map(([k, n]) => `<button class="tab ${UI.pfilter === k ? 'on' : ''}" onclick="UI.pfilter='${k}';render()">${n}</button>`).join('')}</div>
    <div class="pgrid">${list.map(d => { const n = N(d.id); return `<div class="pcard ${n.alive ? '' : 'dead'}" data-npc="${d.id}">${portraitHTML(d.id, 100, 112)}<div class="nm">${d.name}</div><div class="st" style="color:${STANCE[d.stance].color}">● ${STANCE[d.stance].name}</div><div class="st dim">${n.alive ? CITIES[n.city].name + '・友好' + Math.round(n.aff) : '故人'}</div></div>`; }).join('') || '<div class="dim">ここには誰もいない。</div>'}</div>`;
}
function npcDetail(id) {
  const d = D(id), n = N(id), here = cityHere(id);
  return `<div class="npcd"><div>${portraitHTML(id, 200, 236)}${d.imgNote ? `<div class="small dim" style="width:200px;margin-top:4px">肖像：${d.imgNote}</div>` : ''}</div>
    <div class="npcinfo">
      <div class="big">${d.name}</div><div class="small dim">${d.life}　${d.title}</div>
      <div class="small" style="margin-top:4px"><b style="color:${STANCE[d.stance].color}">● ${STANCE[d.stance].name}</b>　所在：${n.alive ? CITIES[n.city].name : '故人'}${n.disgraced ? '（失脚）' : ''}</div>
      <div class="small">研究分野：${d.fields.map(f => FIELDS[f].name).join('・') || 'なし'}　討論の傾向：${biasText(id)}</div>
      <div class="gl" style="margin-top:6px"><span>友好度</span><b>${Math.round(n.aff)}</b></div><div class="cbar pink"><i style="width:${n.aff}%"></i></div>
      <div class="bio">${d.bio}</div>
      ${n.weak ? `<div class="small red">掴んだ弱み：${n.weak}</div>` : ''}${n.hasDirt ? `<div class="small red">※この人物はあなたの秘密を知っている</div>` : ''}${n.bound ? `<div class="small green">次の審査で賛成する（あと${n.bound}回）</div>` : ''}
      <div class="ncmds">${!n.alive ? '' : here ? npcCmds(id).map((c, i) => `<button class="btn ${c.cls || ''}" data-ncmd="${i}" ${c.disabled ? 'disabled' : ''}>${c.label}</button>`).join('') : `<div class="small dim">同じ町にいれば、交流・共同研究・批判・恐喝などができる。</div>`}</div>
    </div></div>`;
}

// ---------- 論文・能力・安全・目標・記録・メニュー ----------
function papersHTML() {
  const p = G.p, sl = slant(), c = CITIES[p.city];
  const acad = p.inTown && c.academy && (!c.minYear || yearIdx() >= c.minYear);
  return `<div style="margin-bottom:10px">${acad ? `<button class="btn green" onclick="submitPaper()">${c.name}の学会に論文を提出する</button>` : '<span class="small dim">論文は大学（学会）のある町で提出できる：' + Object.values(CITIES).filter(c => c.academy).map(c => c.name).join('・') + '</span>'}</div>
    <table class="t">${FIELDS.map((F, f) => `<tr><th>${F.icon} ${F.name}</th>${[...Array(TOPN).keys()].map(i => { const s = p.research[f].pub[i], w = G.pub[f][i]; return `<td class="small" title="${F[sl][i][1]}">${s === 2 ? '<span class="green">◎</span>' : s === 1 ? (p.drafts && p.drafts[f + '-' + i] && p.drafts[f + '-' + i].fair ? `<span class="blue">✉${p.drafts[f + '-' + i].q}</span>` : `<span class="blue">✎${p.drafts && p.drafts[f + '-' + i] ? draftQ(p.drafts[f + '-' + i]) : ''}</span>`) : '<span class="dim">・</span>'} ${s ? F[sl][i][0] : '？？？'}${w && w !== 'player' ? `<br><span class="red">先取：${D(w).name}</span>` : ''}</td>`; }).join('')}</tr>`).join('')}</table>
    <div class="small dim" style="margin-top:6px">◎発表済み　✎推敲中（数字は完成度）　✉清書済み（提出できる）　論文は先に発表した者が名声をひとり占めする。</div>`;
}
const STAT_HELP = [['logic', '論理', '討論で勝ちやすくなる。理性の論法の強さ'], ['auth', '博識', '本を読む（講読）と研究が早く進む。権威の論法の強さ'], ['obs', '観察', '実験・観察で研究が進む。経験の論法の強さ'], ['rhet', '弁論', '人と話す・講義・逃げるのがうまくなる'], ['faith', '信心', '教会に信頼される。説教がよく効く']];
function statusHTML() {
  const p = G.p, gr = globalReason();
  return `<div class="cols2">
    <div><div class="sub">あなたの能力</div>
      ${STAT_HELP.map(([k, n, d]) => `<div class="srow2"><b>${n}</b><div class="cbar blue"><i style="width:${p.stats[k]}%"></i></div><em>${Math.round(p.stats[k])}</em><small>${d}</small></div>`).join('')}
      <div class="kv"><span>年齢</span><b>${p.age}歳</b></div><div class="kv"><span>所属</span><b>${ORDERS[p.order].name}</b></div>${p.origin ? `<div class="kv"><span>出身</span><b>${ORIGINS[p.origin].name}</b></div>` : ''}${(p.traits || []).length ? `<div class="kv"><span>性格</span><b>${p.traits.map(t => TRAITS[t].name + '（' + TRAITS[t].good + '）').join('・')}</b></div>` : ''}
      ${isCleric() ? `<div class="kv"><span>位階</span><b>${RANKS[p.rank]}</b></div><div class="kv"><span>功績</span><b>${Math.round(p.merit)}${p.rank < 5 ? ' / ' + RANK_MERIT[p.rank + 1] : ''}</b></div>` : ''}
      <div class="kv"><span>発見 / 論文</span><b>${totalFound()} / ${totalPub()}</b></div>
      <div class="kv"><span>ひと月の収支</span><b>${signed((p.patron ? PATRONS[p.patron].pension : 0) + (isCleric() ? RANK_INCOME[p.rank] : 0) - guardCost())}</b></div>
      <div class="sub" style="margin-top:10px">時代の流れ</div>
      <div class="kv"><span>ヨーロッパの理性度</span><b>${Math.round(gr)}</b></div><div class="bal"><span>信仰</span><div><i style="left:${gr}%"></i></div><span>理性</span></div>
      <div class="kv"><span>改革の機運</span><b>${Math.round(G.reform)}</b></div><div class="cbar purple"><i style="width:${G.reform}%"></i></div>
    </div>
    <div><div class="sub">勝利への道 ― ${ROUTES[p.route].name}</div><div class="note">${ROUTES[p.route].desc.replace(/\n/g, '<br>')}</div>
      <div class="sub" style="margin-top:10px">書物・器具</div>
      ${p.items.map(id => { const it = ITEMS.find(x => x.id === id); return `<div class="small">・${it.name}（${it.fields.map(f => FIELDS[f].name).join('・')}+${it.bonus}）</div>`; }).join('') || '<div class="small dim">なし</div>'}</div>
  </div>`;
}
function safetyHTML() {
  const p = G.p;
  return `<div class="cols2"><div>
      <div class="note">教会との関係が<b>-35</b>を下回ると刺客が来る。異端の嫌疑が<b>70</b>を超えると異端審問に呼ばれる。<br>護衛：傭兵（ボローニャ・ロンドン）／テンプル騎士（パリ・弾圧前）／ドイツ騎士団（マリエンブルク）／弁護人（ボローニャ）</div>
      <div class="sub" style="margin-top:10px">護衛</div>
      <table class="t">${p.guards.map((g, i) => `<tr><td>${GUARDS[g].name}</td><td>強さ${GUARDS[g].power}</td><td>月${GUARDS[g].cost}</td><td><button class="btn red sm" onclick="G.p.guards.splice(${i},1);render()">解雇</button></td></tr>`).join('') || '<tr><td class="dim">護衛はいない</td></tr>'}</table></div>
    <div>
      <div class="kv"><span>防衛力</span><b>${defense()}</b></div>
      <div class="kv"><span>教会との関係</span><b>${signed(p.church)}</b></div>
      <div class="kv"><span>異端の嫌疑</span><b>${Math.round(p.susp)}</b></div>
      <div class="kv"><span>庇護者</span><b>${p.patron ? PATRONS[p.patron].name : 'なし'}</b></div>
      <div class="kv"><span>弁護人</span><b>${p.lawyer ? 'あり' : 'なし'}</b></div>
      <div class="kv"><span>秘密（恐喝の種）</span><b>${p.secrets}</b></div>
    </div></div>`;
}
function goalsHTML() {
  const { L, i } = curGoal();
  return `<div class="goals">${L.map((g, j) => `<div class="goal ${j < i || (g.ok() && j !== i) ? 'done' : j === i ? 'now' : ''}"><span class="gn">${j < i || g.ok() ? '✔' : j + 1}</span><div><b>${g.t}</b><small>${g.h}</small></div>${j === i ? `<button class="btn green sm" data-goal="${j}">行く</button>` : ''}</div>`).join('')}</div>`;
}
function logHTML() { return `<div class="log">${G.log.map(l => `<div><span class="y">${l.d}</span>${l.t}</div>`).join('')}</div>`; }
function commonsName(u) { const parts = u.split('?')[0].split('/'); return decodeURIComponent(u.includes('/thumb/') ? parts[parts.length - 2] : parts[parts.length - 1]); }
function systemHTML() {
  const urls = [...new Set(NPCS.map(n => n.img).filter(Boolean))].filter(u => u.startsWith('http'));
  return `<div class="menubtns"><button class="btn" onclick="autosave();toast('セーブした')">セーブ</button><button class="btn" onclick="if(load())toast('ロードした')">ロード</button>
    ${G.tut === null ? `<button class="btn gray" onclick="G.tut={step:1,lectio:false};tutShow();closePanel()">チュートリアルをもう一度</button>` : ''}
    <button class="btn red" onclick="if(confirm('タイトルに戻りますか？（オートセーブは残ります）'))titleScreen()">タイトルへ</button></div>
    <div class="note">・毎月オートセーブされます。<br>・操作：WASD／矢印キー／クリックで移動、Eで入る・話す、Escで閉じる。<br>・町・地図・建物の中・出来事はすべてドット絵で描いています。地図の地形はNASAの衛星画像（パブリックドメイン）をもとに生成しました。<br>・人物の肖像はWikimedia Commonsから読み込んでいます（インターネット接続が必要）。中世の人物の多くは同時代の肖像が残っておらず、後世の想像画・彫像を含みます。<br>・この世界では12〜16世紀の人物が時代を越えて同じ舞台に集います。人物紹介は史実に基づいています。</div>
    <div class="sub" style="margin-top:10px">画像クレジット（各ファイルの作者・ライセンスはリンク先を参照）</div>
    <div class="small dim" style="margin:4px 0">主人公の顔・一部の人物の肖像はプレイヤー提供の画像：${PORTRAITS.map(p => p.note).join('、')}</div><div class="credits">${urls.map(u => { const n = commonsName(u); return `<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(n)}" target="_blank" rel="noopener">${n}</a>`; }).join('')}</div>`;
}

function genCmd(k) {
  const p = G.p;
  if (k === 'copy') act(10, () => { p.money += 6; stat('auth', 0.2); toast('写本を書き写した（+6フローリン）'); });
  if (k === 'sermon') act(10, () => { const v = (1.5 + p.stats.faith / 30) * clamp(G.reason[p.city] / 40, 0.25, 1.2); addReason(p.city, -v); p.merit += 3; p.fame += 1; stat('faith', 0.5); stat('rhet', 0.3); toast(`説教した（${CITIES[p.city].name}の理性度-${v.toFixed(1)}・功績+3）`); });
  if (k === 'summa') {
    if (p.route !== 'harmony') return toast('「大全」の献呈は調和派の哲学者の道。');
    const ok = [[p.fame >= 700, `名声700以上（現在${Math.round(p.fame)}）`], [p.church >= 50, `教会との関係50以上（現在${Math.round(p.church)}）`], [totalPub() >= 20, `発表した論文20以上（現在${totalPub()}）`]];
    showModal({ title: '「大全」の献呈', scene: 'oldpeter', text: ok.map(c => (c[0] ? '✔ ' : '✘ ') + c[1]).join('\n'), choices: [{ label: '献呈する', disabled: !ok.every(c => c[0]), fn: () => ending('summa') }, { label: 'やめる', cls: 'gray' }] });
  }
}
function rest() { if (G.over) return; const night = todIdx() === 2; act(30, () => { const h = night ? 24 : 10; G.p.health = Math.min(100, G.p.health + h); toast(night ? `ぐっすり眠った（健康+${h}）` : `少し横になって休んだ（健康+${h}）　※夜に休むとよく回復する`); }); }

// ---------- 旅と町 ----------
function onDayPass(sea) {
  const p = G.p;
  passSlots(1);
  if (!G || G.over) return;
  if (sea) { if (p.money >= 4) p.money -= 4; else p.health -= 6; }
  if (!sea) {
    const bandit = (guardPower() + (p.armor || 0)) < 15 ? 0.1 : 0.03;
    if (chance(bandit)) Q.push({ special: 'bandits' });
    else if (chance(0.06)) { stat('faith', 1); p.church += 1; toast('巡礼者の一団と道連れになった（信心+1）'); }
    else if (chance(0.06)) { p.health = Math.min(100, p.health + 8); toast('街道沿いの修道院に一夜の宿を借りた（健康+8）'); }
    else if (chance(0.05)) { const ss = NPCS.filter(d => active(d.id) && scholar(d.id)); if (ss.length) { const d = pick(ss); N(d.id).aff += 5; toast(`旅籠で${d.name}と同宿し、夜更けまで語り合った（友好度+5）`); } }
  } else if (chance(0.1)) { p.health -= 6; toast('嵐で船が揺れた……（健康-6）'); }
  renderHUD();
  flushQ();
}
const _runSpecial = runSpecial;
runSpecial = function (ev) {
  if (ev.special !== 'bandits') return _runSpecial(ev);
  const p = G.p, atk = 18 + ri(0, 30);
  showModal({ title: '街道の盗賊', scene: 'bandits', text: `森の中の街道で、武器を持った男たちが行く手をふさいだ。\n「命が惜しけりゃ、持ち物を置いていきな」\n\n盗賊の強さ：およそ${Math.round(atk / 10) * 10}　あなたの防衛力：${defense()}`,
    choices: [
      { label: '迎え撃つ', fn: () => fight(atk) },
      { label: `金を渡す（${Math.min(p.money, 30)}フローリン）`, fn: () => { p.money -= Math.min(p.money, 30); } },
      { label: `逃げる（成功率${Math.round(escapeRate() * 100)}%）`, fn: () => { if (chance(escapeRate())) toast('なんとか逃げ切った。'); else fight(atk + 10); } }] });
};
function onEnterTown(id) {
  const c = CITIES[id];
  const b = $('#banner');
  b.innerHTML = `<div class="bnplate"><img src="${citySprite(id).toDataURL()}" alt=""><div><div class="bnname">${c.name}</div><div class="bnrealm">${c.realm}${c.academy ? '・大学のある町' : ''}</div></div></div>`;
  b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
  if (!G.flags['visit_' + id]) { G.flags['visit_' + id] = true; log(`${c.name}に着いた。`); }
  render();
}
function onExitTown() { UI.building = null; render(); }

function onHotkey(k) {
  if (!G || !$('#title').classList.contains('hidden')) return;
  if (!$('#modal').classList.contains('hidden')) return;
  if (k === 'escape') { if (UI.panel) closePanel(); else if (UI.building) closeBuilding(); else if (ENG.inside) leaveBuilding(); else togglePanel('system'); return; }
  if (G.over) return;
  if ((k === 'e' || k === 'enter' || k === ' ') && !uiBlocking()) { interact(); return; }
  const map = { t: 'topics', r: 'lab', p: 'people', l: 'papers', i: 'status', k: 'safety', g: 'goals', j: 'log', o: 'system' };
  if (map[k]) togglePanel(map[k]);
}

// ---------- タイトルと始めかた ----------
const ROUTE_PLAIN = {
  harmony: { who: '教会と手を組む哲学者', look: 'dominican', scene: 'lecture', what: '研究して論文を書き、教会と仲良くしながら名声を上げる。', win: '論文20本・名声700・教会との関係50をそろえ、ローマで「大全」を献呈する。', diff: 1, danger: 1, rec: 'はじめての方におすすめ' },
  separate: { who: '教会とたたかう自由な哲学者', look: 'franciscan', scene: 'theses', what: '教会ににらまれながら研究する。護衛を雇い、王や皇帝に守ってもらう。', win: '名声500・ヨーロッパの理性度60にして、ルターと宗教改革を起こす。', diff: 3, danger: 3, rec: '命を狙われるスリル' },
  church: { who: '出世をめざす聖職者', look: 'pope', scene: 'pope', what: '説教・異端審問・禁書で哲学者をおさえ、位を上げていく。', win: '教皇になり、ヨーロッパの理性度を25以下にする（宗教改革は防ぐ）。', diff: 2, danger: 2, rec: '出世と権力のゲーム' },
};
const AUTO_ALLOC = { harmony: { auth: 5, logic: 5 }, separate: { logic: 5, obs: 5 }, church: { faith: 5, rhet: 5 } };
const ORDER_PLAIN = { dominican: '黒白の衣。教会に信頼される（教会＋15・信心＋10・博識＋5）', franciscan: '茶色の衣。考える力が強い（論理＋10・観察＋5）', secular: '修道会に入らない先生。お金持ち（所持金＋60・弁論＋10）' };
function bigCharURL(L, s = 5, dir = 'down') { return cached('big|' + JSON.stringify(L) + s + dir, () => { const c = document.createElement('canvas'); c.width = 20 * s; c.height = 36 * s; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(charSprite(L, dir, 0), 0, 0, 20 * s, 36 * s); return c.toDataURL(); }); }
function titleScreen() {
  G = null; closeModal(); Q.length = 0; UI.panel = null; UI.building = null;
  $('#hud').innerHTML = ''; $('#panel').classList.add('hidden'); $('#panel').innerHTML = ''; $('#tut').classList.add('hidden'); $('#banner').innerHTML = '';
  const T = $('#title'); T.classList.remove('hidden');
  const has = !!localStorage.getItem(SAVE_KEY);
  const sel = { route: null, order: 'dominican', name: 'グイレルムス', tut: true, portrait: null, origin: 'france', traits: [], alloc: {}, custom: false };
  const home = () => {
    T.innerHTML = `<div class="tscreen"><div class="tlogo"><div class="tl-small">中世ヨーロッパ 学問と信仰の物語</div><h1>理性と信仰</h1><div class="tsub">RATIO ET FIDES</div>
      <div class="tbtns"><button class="tbtn" id="tNew">はじめから</button>${has ? '<button class="tbtn alt" id="tCont">つづきから</button>' : ''}</div>
      <div class="tl-foot">1310年、パリ。哲学と教会が、真理をめぐって争っていた。</div><a class="tback" href="../../">← ゲーム一覧にもどる</a></div></div>`;
    $('#tNew').onclick = routeStep; if (has) $('#tCont').onclick = () => load();
  };
  const stars = n => '★'.repeat(n) + '<i>' + '★'.repeat(3 - n) + '</i>';
  const routeStep = () => {
    T.innerHTML = `<div class="tscreen"><div class="tstep"><div class="thead"><span class="tnum">1/2</span>あなたは、どの道を歩みますか？</div>
      <div class="rcards">${Object.entries(ROUTES).map(([k, r]) => { const R = ROUTE_PLAIN[k]; return `<div class="rcard ${k}" data-r="${k}">
        <div class="rart"><img class="rbg" src="${sceneURL(R.scene)}"><img class="rch" src="${bigCharURL(lookOf(R.look, rngOf('route' + k)), 4)}"><span class="rrec">${R.rec}</span></div>
        <div class="rbody"><h3>${r.name}</h3><div class="rwho">${R.who}</div>
          <dl><dt>やること</dt><dd>${R.what}</dd><dt>勝ち方</dt><dd>${R.win}</dd></dl>
          <div class="rstars"><span>むずかしさ <b>${stars(R.diff)}</b></span><span>危険 <b class="dg">${stars(R.danger)}</b></span></div>
          <button class="btn green wide">この道を選ぶ</button></div></div>`; }).join('')}</div>
      <div class="tnav"><button class="btn gray" id="tBack">もどる</button></div></div></div>`;
    T.querySelectorAll('[data-r]').forEach(el => el.onclick = () => { if (sel.route !== el.dataset.r) { sel.route = el.dataset.r; sel.order = sel.route === 'separate' ? 'franciscan' : 'dominican'; sel.alloc = {}; sel.custom = false; } makeStep(); });
    $('#tBack').onclick = home;
  };
  const STATN = STAT_HELP;
  const POINTS = 10;
  const baseStats = () => {
    const st = { logic: 30, auth: 30, obs: 25, rhet: 30, faith: 30 }, r = sel.route;
    if (r === 'harmony') { st.auth += 10; st.logic += 5; } if (r === 'separate') { st.logic += 10; st.obs += 10; } if (r === 'church') { st.faith += 20; st.auth += 10; }
    const o = ORDERS[sel.order]; for (const k in o.stats) st[k] += o.stats[k];
    if (sel.origin) for (const k in ORIGINS[sel.origin].stat) st[k] += ORIGINS[sel.origin].stat[k];
    sel.traits.forEach(t => { for (const k in (TRAITS[t].stat || {})) st[k] += TRAITS[t].stat[k]; });
    return st;
  };
  const alloc = () => sel.custom ? sel.alloc : AUTO_ALLOC[sel.route];
  const used = () => Object.values(sel.alloc).reduce((a, b) => a + b, 0);
  const makeStep = () => {
    const base = baseStats(), A = alloc(), left = POINTS - used();
    const faceImg = i => i === null ? `<img class="pix" src="${bigCharURL(lookOf(sel.order, rngOf('me' + sel.name)), 3)}">` : `<img src="${PORTRAITS[i].src}">`;
    const faces = [null, ...PORTRAITS.map((pt, i) => i).sort((a, b) => (PORTRAITS[b].order === sel.order) - (PORTRAITS[a].order === sel.order))];
    T.innerHTML = `<div class="tscreen"><div class="tstep make"><div class="thead"><span class="tnum">2/2</span>あなたの姿と生まれを決めましょう<small>（あとから変えられないが、どれを選んでも遊べる）</small></div>
      <div class="mk">
        <div class="mkl">
          <div class="mrow"><label>顔</label><div class="faces">${faces.map(i => `<div class="face ${sel.portrait === i ? 'on' : ''}" data-f="${i === null ? -1 : i}" title="${i === null ? 'ドット絵の顔' : PORTRAITS[i].note}">${faceImg(i)}</div>`).join('')}</div></div>
          <div class="mrow"><label>名前</label><input id="pname" value="${sel.name}" maxlength="12"></div>
          <div class="mrow"><label>所属</label><div class="opts">${Object.entries(ORDERS).map(([k, o]) => `<button class="opt ${sel.order === k ? 'on' : ''}" data-o="${k}"><b>${o.name}</b><span>${ORDER_PLAIN[k]}</span></button>`).join('')}</div></div>
          <div class="mrow"><label>出身</label><div class="opts six">${Object.entries(ORIGINS).map(([k, o]) => `<button class="opt ${sel.origin === k ? 'on' : ''}" data-g="${k}"><b>${o.name}</b><span>${CITIES[o.city].name}から出発・${Object.entries(o.stat).map(([s, v]) => STATN.find(x => x[0] === s)[1] + '＋' + v).join('・')}${o.money ? '・お金＋' + o.money : ''}</span></button>`).join('')}</div></div>
          <details class="adv" ${sel.custom ? 'open' : ''}><summary>こだわり設定（性格・能力の振り分け）<small>開かなければ、おまかせで決まります</small></summary>
            <div class="advin"><div class="sub">性格（2つまで・なくてもよい）</div><div class="traits">${Object.entries(TRAITS).map(([k, t]) => `<div class="trc ${sel.traits.includes(k) ? 'on' : ''}" data-t="${k}"><b>${t.name}</b><span class="g">◎ ${t.good}</span><span class="bd">▲ ${t.bad}</span></div>`).join('')}</div>
            <div class="sub">能力ポイント　残り <b>${sel.custom ? left : 0}</b> / ${POINTS}</div>
            <div class="allot">${STATN.map(([k, n]) => `<div class="al"><b>${n}</b><button class="btn gray sm" data-m="${k}" ${sel.custom && sel.alloc[k] ? '' : 'disabled'}>－</button><span>${(A[k] || 0)}</span><button class="btn sm" data-p="${k}" ${!sel.custom || left ? '' : 'disabled'}>＋</button></div>`).join('')}</div></div></details>
        </div>
        <div class="mkr">
          <div class="pv"><div class="pvface">${sel.portrait === null ? `<img class="pix" src="${bigCharURL(lookOf(sel.order, rngOf('me' + sel.name)), 3)}">` : `<img src="${PORTRAITS[sel.portrait].src}">`}</div>
            <div><div class="pvname">${sel.name || 'グイレルムス'}</div><div class="pvtag">${ROUTES[sel.route].name}</div><div class="small">${ORDERS[sel.order].name}・${ORIGINS[sel.origin].name}生まれ</div>${sel.traits.length ? `<div class="small">性格：${sel.traits.map(t => TRAITS[t].name).join('・')}</div>` : ''}</div></div>
          <div class="pvstats">${STATN.map(([k, n, d]) => { const v = base[k] + (A[k] || 0); return `<div class="pvs"><b>${n}</b><div class="cbar blue"><i style="width:${v}%"></i></div><em>${v}</em><small>${d}</small></div>`; }).join('')}</div>
          <div class="pvgoal"><b>勝ち方</b>${ROUTE_PLAIN[sel.route].win}</div>
          <label class="chk"><input type="checkbox" id="ptut" ${sel.tut ? 'checked' : ''}> 先生が遊び方を教えてくれる（おすすめ）</label>
          <div class="tnav2"><button class="btn gray" id="tBack">道を選びなおす</button><button class="tbtn" id="tGo">旅立つ</button></div>
        </div>
      </div></div></div>`;
    const keep = () => { sel.name = $('#pname').value; sel.tut = $('#ptut').checked; };
    T.querySelectorAll('[data-o]').forEach(el => el.onclick = () => { keep(); sel.order = el.dataset.o; makeStep(); });
    T.querySelectorAll('[data-g]').forEach(el => el.onclick = () => { keep(); sel.origin = el.dataset.g; makeStep(); });
    T.querySelectorAll('[data-f]').forEach(el => el.onclick = () => { keep(); const f = +el.dataset.f; sel.portrait = f < 0 ? null : f; makeStep(); });
    T.querySelectorAll('[data-t]').forEach(el => el.onclick = () => { keep(); const k = el.dataset.t; if (sel.traits.includes(k)) sel.traits = sel.traits.filter(x => x !== k); else if (sel.traits.length < 2) sel.traits.push(k); else { toast('性格は2つまで'); return; } sel.custom = true; makeStep(); });
    const toCustom = () => { if (!sel.custom) { sel.custom = true; sel.alloc = { ...AUTO_ALLOC[sel.route] }; } };
    T.querySelectorAll('[data-p]').forEach(el => el.onclick = () => { keep(); toCustom(); if (POINTS - used() <= 0) return; const k = el.dataset.p; sel.alloc[k] = (sel.alloc[k] || 0) + 1; makeStep(); });
    T.querySelectorAll('[data-m]').forEach(el => el.onclick = () => { keep(); const k = el.dataset.m; if (sel.alloc[k]) sel.alloc[k]--; makeStep(); });
    const adv = T.querySelector('details.adv'); adv.addEventListener('toggle', () => { if (adv.open && !sel.custom) { keep(); toCustom(); makeStep(); } });
    $('#pname').oninput = () => { sel.name = $('#pname').value; T.querySelector('.pvname').textContent = sel.name || 'グイレルムス'; };
    $('#tBack').onclick = () => { keep(); routeStep(); };
    $('#tGo').onclick = () => { keep(); newGame(sel.route, sel.name.trim() || 'グイレルムス', sel.order, sel.tut, { origin: sel.origin, traits: sel.traits.slice(), alloc: { ...alloc() }, portrait: sel.portrait }); };
  };
  home();
}

// ---------- チュートリアル ----------
function TUT() {
  const p = G.p, M = D(MENTOR[p.route]).name;
  const danger = {
    separate: '分離派の道は危険だ。論文を出すほど教会との関係が下がり、異端の嫌疑が上がる。関係が-35を下回れば刺客、嫌疑70で異端審問だ。護衛を雇い、皇帝や王の庇護を得なさい。左の「身の安全」で確かめられる。',
    harmony: '調和派は教会と手を取り合う道だ。教会との関係を高く保ちながら論文を積み上げ、最後にローマのサン・ピエトロで「大全」を献呈すれば、教会はあなたの理性なしには立てなくなる。',
    church: '聖職者は説教で町の理性度を下げ、功績を積み、アヴィニョンの教皇宮殿で昇進を願い出る。司祭になれば異端審問ができる。ルターの宗教改革だけは起こさせてはならない。',
  }[p.route];
  return [
    { t: `よく来た、${p.name}。私は${M}だ。この世界の歩き方を教えよう。\n目標は「${ROUTE_UI[p.route].one}」こと。`, next: true },
    { t: 'WASDキーか矢印キー、または地面をクリックすると歩ける。町の中を少し歩いてみなさい。', cond: () => ENG.movedTotal - (G.tut.m0 || 0) > 250 },
    { t: '画面の上に「次の目標」が出ている。迷ったら「行く」を押せば、その場所まで歩いていく。\n下に並んだ札（建物・人物）を押しても、そこへ向かえる。どこかの建物に入ってみなさい。', cond: () => !!ENG.inside },
    { t: '建物の中も歩ける。札の付いた物（書記の机・講義台・掲示板……）や人に近づいてEを押すと、それを使える。\n大学なら論文の提出や講義、宮廷なら謁見、酒場なら噂話。終わったら入口のマットから外へ（Escでも出られる）。', cond: () => !ENG.inside },
    { t: '研究は住まいの机で行う。最初の住まいは宿の2階の借り部屋だ。入って机でEを押すか、左の「研究」を押しなさい。\n町にはパン屋・鍛冶屋・酒場・薬屋などのお店もある（下の「お店」）。', cond: () => UI.panel === 'lab' },
    { t: '研究は4つの手順だ。\n講読（本を読む）→ 問題提起（問いを立てる）→ 討論（論証を詰める）→ 註解（講読と論証が両方100で発見！）\nまず「講読」を1回やってみなさい。', cond: () => G.tut.lectio },
    { t: '上の帯の「第○週」が進んだのがわかるか？ 何か行動するたびに1週間が過ぎる。4週で1か月だ。\n発見したら、大学のある町で論文として提出する。書斎を閉じなさい（Esc）。', cond: () => !UI.panel },
    { t: '町には史実の人物が歩いている。名札の付いた人に近づいてEで話しかけてみなさい。交流・共同研究・批判、ときには弱みを握って恐喝も……。', cond: () => UI.panel === 'npc', next: true },
    { t: danger, next: true },
    { t: '町の手前の門（下の札「町を出る」）から出ると、ヨーロッパの地図を歩いて旅ができる。歩いた距離で週が進む（パリ→オックスフォードで約1週、パリ→ローマで約4週）。海に入れば船になり、厩舎で馬を買えば速くなる。門から出てみなさい。', cond: () => !G.p.inTown && !UI.panel },
    { t: '町に近づいてEで入れる。名札の玉の色はその町の理性度（赤＝信仰、青＝理性）。\n自分の能力と勝ち方は左の「能力」で確かめられる。あとは自由に歩きなさい。健闘を祈る！', next: true, last: true },
  ];
}
function tutShow() {
  const el = $('#tut');
  if (!G || !G.tut) { el.classList.add('hidden'); return; }
  const steps = TUT(), st = steps[G.tut.step];
  if (!st) { G.tut = null; el.classList.add('hidden'); return; }
  if (G.tut.step === 1 && G.tut.m0 === undefined) G.tut.m0 = ENG.movedTotal;
  el.classList.remove('hidden');
  el.innerHTML = `<div class="tutp">${portraitHTML(MENTOR[G.p.route], 70, 80)}</div><div class="tutb"><div class="tutn">${D(MENTOR[G.p.route]).name}<span>${G.tut.step + 1}/${steps.length}</span></div><div class="tutt">${st.t.replace(/\n/g, '<br>')}</div>
    <div class="tutbtn">${st.next ? `<button class="btn green sm" onclick="tutNext()">${st.last ? '終わる' : '次へ'}</button>` : '<span class="small dim">（やってみよう）</span>'}<button class="btn gray sm" onclick="G.tut=null;tutShow()">スキップ</button></div></div>`;
}
function tutNext() { if (!G.tut) return; G.tut.step++; if (G.tut.step === 1) G.tut.m0 = ENG.movedTotal; tutShow(); }
function tutTick() {
  if (!G || !G.tut || !$('#modal').classList.contains('hidden')) return;
  const st = TUT()[G.tut.step];
  if (!st) { G.tut = null; tutShow(); return; }
  if ($('#tut').classList.contains('hidden')) tutShow();
  if (st.cond && st.cond()) tutNext();
}

fit();
titleScreen();
