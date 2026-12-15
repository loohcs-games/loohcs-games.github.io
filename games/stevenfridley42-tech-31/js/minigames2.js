// ===== 任務の小ゲーム（第10段階）：飲み比べ・闇取引・宮廷・廃修道院・証人・巡礼路・競売・月食・薬草・解剖・暗号・計算・任意討論・写字生 =====
const ROMAN = n => { let s = ''; for (const [a, b] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= a) { s += b; n -= a; } return s; };
const m2bar = (v, max, cls = '') => `<span class="m2bar ${cls}"><i style="width:${clamp(v / max * 100, 0, 100)}%"></i></span>`;
const pc = x => Math.round(x * 100) + '%';

// 館の見取り図（図書館の閉架・審問所の記録庫）
const LIB_MAP = [
  '####################',
  '#E..S#BB.BB.BB.BB..#',
  '#....D.............#',
  '#.TT.#BB.BB.BB.BB.S#',
  '#S...#.............#',
  '##D###BB.BB.BB.BB..#',
  '#....D.............#',
  '#.S..#####D####D####',
  '#....#S...TT...#BBB#',
  '#BB..D.........D...#',
  '#....#..TT...S.#..S#',
  '#S..B#BBB..BB..#BBB#',
  '####################'];
const ARCH_MAP = [
  '####################',
  '#E...#S..BBB..S#BBB#',
  '#....D.........D...#',
  '#.TT.#..TT..TT.#..S#',
  '#S...#.........#...#',
  '###D########D###D###',
  '#......S#....S#....#',
  '#.BBB...D.TT..D.BB.#',
  '#.....S.#.....#..S.#',
  '###D#####.....##D###',
  '#S...BB.D..T..D.B..#',
  '#BB....S#S....#S..B#',
  '####################'];

// ================= 酒場の飲み比べ（ライバルの覚え書き） =================
function mgDrink(o, cb) {
  const p = G.p, tol = 10 + ((p.traits || []).includes('robust') ? 2 : 0);
  let me = 0, rv = 0, sus = 0, round = 0, done = false, lastK = ''; const clues = [];
  const CL = shuf([`「……論の要はな、${o.item}の第三葉の余白にある」`, '「反論はこう来る。だから先に区別を立てておくんだ……ひっく」', '「結論は誰にも言うなよ。覚え書きは寝台の下の箱だ」', '「アヴィセンナのあの一節を、逆に読めばいい。逆にだ！」']);
  const el = mgOpen(`酒場の飲み比べ ― ${o.rival}`, '酔わせて、覚え書きの中身を聞き出す', `<div class="m2 m2drink"><div class="dkL"><div class="dkface"><b>${o.rival}</b><div class="dkmug"></div>${'<span>酔い</span>'}<div class="dkrv"></div><span>怪しみ</span><div class="dksus"></div></div>
    <div class="dkface me"><b>あなた</b><div class="dkmug"></div><span>酔い</span><div class="dkme"></div><span>聞き出した</span><div class="dkcl"></div></div></div>
    <div class="dkR"><div class="dksay parch"></div><div class="dkbtn"></div><div class="dklog"></div></div></div>`);
  const $s = s => el.querySelector(s);
  const ACTS = [
    ['drink', '一緒に飲む', '自分も相手も酔う。相手が打ち解ける'],
    ['dump', `こっそり酒を捨てる（${pc(clamp(.45 + p.stats.obs / 200, .3, .85))}）`, '見つかると怪しまれる'],
    ['toast', '乾杯を勧める', '相手を酔わせる。続けると怪しまれる'],
    ['ask', '研究の話を振る', '十分に酔っていれば口を滑らせる'],
    ['water', '水を頼む', '酔いがさめるが、少し怪しまれる'],
  ];
  function show(t) {
    $s('.dksay').innerHTML = t;
    $s('.dkrv').innerHTML = m2bar(rv, 12, 'amber'); $s('.dksus').innerHTML = m2bar(sus, 5, 'red'); $s('.dkme').innerHTML = m2bar(me, tol, 'amber'); $s('.dkcl').innerHTML = '●'.repeat(clues.length) + '○'.repeat(3 - clues.length);
    el.querySelectorAll('.dkmug')[0].textContent = '🍺'.repeat(1 + Math.floor(rv / 3)); el.querySelectorAll('.dkmug')[1].textContent = '🍺'.repeat(1 + Math.floor(me / 3));
    $s('.dkbtn').innerHTML = ACTS.map(a => `<button class="btn" data-k="${a[0]}"><b>${a[1]}</b><small>${a[2]}</small></button>`).join('');
    $s('.dkbtn').querySelectorAll('button').forEach(b => b.onclick = () => play(b.dataset.k));
  }
  const addLog = t => $s('.dklog').insertAdjacentHTML('afterbegin', `<div>${t}</div>`);
  function play(k) {
    if (done) return; round++; let t = '';
    if (k === 'drink') { me += 1.4 + Math.random() * .6; rv += 1.3; sus = Math.max(0, sus - .6); t = pick(['「いい酒だ！ さあ、もう一杯」', '「君もなかなか飲むな」（肩を叩かれた）']); }
    if (k === 'dump') { if (chance(clamp(.45 + p.stats.obs / 200, .3, .85))) { rv += 1.4; t = '（足もとの藁にこっそり捨てた。相手は気づかず飲み干した）'; } else { sus += 2; t = '<b class="red">「おい、今なにをした？」</b>（じろりとにらまれた）'; } }
    if (k === 'toast') { rv += 1.6 + p.stats.rhet / 120; me += 1.3; sus += lastK === 'toast' ? 1.4 : .5; t = lastK === 'toast' ? '「また乾杯か？ 君、私を酔わせたいのか」' : pick(['「アリストテレスに乾杯！」「乾杯！」', '「パリの学寮に乾杯！」（相手が一気に飲み干した）']); }
    if (k === 'ask') { const need = 3 + clues.length * 2.2; if (rv >= need) { const c = CL[clues.length]; clues.push(c); t = `${c}<br><b>――聞き出した！</b>`; } else { sus += 1.2; t = pick(['「……なぜそんなことを聞く？」（まだ酔いが足りない）', '「研究の話は酒がまずくなる」']); } }
    if (k === 'water') { me = Math.max(0, me - 2); sus += .6; t = '「水だと？ 学者のくせに弱いな」'; }
    lastK = k; addLog(`${ACTS.find(a => a[0] === k)[1].replace(/（.*）/, '')}：相手の酔い ${rv.toFixed(1)}`);
    if (clues.length >= 3) return end(true, false);
    if (rv >= 12) return end(true, true);
    if (me >= tol) return end(false, 'me');
    if (sus >= 5) return end(false, 'sus');
    show(t);
  }
  function end(ok, why) {
    done = true;
    if (ok) { const q = clamp(.55 + (tol - me) / tol * .3 + clues.length * .05 - (why === true ? .1 : 0), .5, 1); return mgEnd(cb, { ok: true, q, asleep: why === true }, why === true ? '相手が寝込んだ！' : '覚え書きの中身を聞き出した！', why === true ? `${o.rival}は机に突っ伏していびきをかき始めた。\n鞄の覚え書きを、急いで書き写した。` : `${clues.join('\n')}\n\n――これで論の筋道がわかった。`); }
    mgEnd(cb, { ok: false, why }, why === 'me' ? '先に酔いつぶれた……' : '怪しまれた', why === 'me' ? '気がつくと朝だった。財布が少し軽い。' : `${o.rival}「……君、何を探っている？」\n相手は勘定を置いて出ていった。`);
  }
  show(`${o.rival}「おや、こんな所で会うとは。一杯どうだ？」`);
}

// ================= 禁書の闇取引 =================
function mgBlack(o, cb) {
  const p = G.p, A = { hat: ['赤い頭巾', '黒いつば広帽', '灰色のフード'], shoe: ['新しい革靴', '擦り切れた靴', '木靴'], hand: ['金の指輪', '汚れた包帯', '黒い手袋'], voice: ['ヴェネツィア訛り', '北の訛り', '南の訛り'] };
  const P = {}; for (const k in A) P[k] = shuf([0, 1, 2]);
  const roles = shuf(['real', 'spy', 'fake']), men = [0, 1, 2].map(j => ({ role: roles[j], hat: A.hat[P.hat[j]], shoe: A.shoe[P.shoe[j]], hand: A.hand[P.hand[j]], voice: A.voice[P.voice[j]], seen: {} }));
  const real = men.find(m => m.role === 'real'), spy = men.find(m => m.role === 'spy');
  let looks = 3, done = false, chosen = null;
  const el = mgOpen('夜の闇市', `「${o.item}」を売るという男が3人。本物の売り手は1人だけ`, `<div class="m2 m2black"><div class="bkL"><div class="bktip parch"><b>情報屋の耳打ち</b><br>「本物の売り手は<b>${real.hand}</b>をして、<b>${real.voice}</b>で話す」<br>「気をつけな。審問所の密告者が混じってる。そいつは<b>${spy.shoe}</b>を履いてる」</div><div class="bkmen"></div></div><div class="bkR"><div class="bkinfo"></div><div class="bksay parch"></div></div></div>`);
  const $s = s => el.querySelector(s);
  function draw() {
    $s('.bkinfo').innerHTML = `調べられる回数：<b>${looks}</b><br><small>近づけば手元が、話しかければ訛りがわかる。調べすぎると目立つ。</small><br>所持金 ${Math.round(p.money)}F`;
    $s('.bkmen').innerHTML = men.map((m, j) => `<div class="bkman"><div class="bkfig">${manSVG(m)}</div><b>${['左', '中', '右'][j]}の男</b><div>帽子：${m.hat}</div><div>靴：${m.shoe}</div><div>手元：${m.seen.hand ? m.hand : '？'}</div><div>話し方：${m.seen.voice ? m.voice : '？'}</div>
      <div class="bkbtn">${!m.seen.hand ? `<button class="btn sm" data-l="${j}|hand" ${looks ? '' : 'disabled'}>近づいて手元を見る</button>` : ''}${!m.seen.voice ? `<button class="btn sm" data-l="${j}|voice" ${looks ? '' : 'disabled'}>話しかける</button>` : ''}<button class="btn sm green" data-c="${j}">この男と取引する</button></div></div>`).join('') + `<button class="btn sm gray bkquit">今夜はやめておく</button>`;
    el.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { const [j, k] = b.dataset.l.split('|'); men[j].seen[k] = true; looks--; $s('.bksay').innerHTML = k === 'voice' ? `${['左', '中', '右'][j]}の男「……何の用だ」（${men[j].voice}だ）` : `${['左', '中', '右'][j]}の男の手元を盗み見た。${men[j].hand}だ。`; draw(); });
    el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => choose(men[+b.dataset.c]));
    $s('.bkquit').onclick = () => { done = true; mgClose(); cb({ cancel: true }); };
  }
  function manSVG(m) {
    const hat = { '赤い頭巾': '<path d="M14 22 Q30 0 46 22Z" fill="#a8302a"/>', '黒いつば広帽': '<rect x="8" y="18" width="44" height="4" fill="#1a1a1a"/><rect x="18" y="8" width="24" height="12" fill="#1a1a1a"/>', '灰色のフード': '<path d="M12 34 Q12 6 30 6 Q48 6 48 34 L42 34 Q42 16 30 16 Q18 16 18 34Z" fill="#6a6a6a"/>' }[m.hat];
    const shoe = { '新しい革靴': '#6a3a1a', '擦り切れた靴': '#4a3a2a', '木靴': '#c8a060' }[m.shoe];
    return `<svg viewBox="0 0 60 100" width="60" height="100"><rect x="16" y="36" width="28" height="44" fill="#3a3040"/><circle cx="30" cy="26" r="10" fill="#d8b088"/>${hat}<rect x="18" y="80" width="9" height="14" fill="#2a2430"/><rect x="33" y="80" width="9" height="14" fill="#2a2430"/><rect x="15" y="92" width="13" height="6" fill="${shoe}"/><rect x="32" y="92" width="13" height="6" fill="${shoe}"/></svg>`;
  }
  function choose(m) {
    if (done) return; chosen = m;
    if (m.role === 'spy') { done = true; return mgEnd(cb, { ok: false, spy: true }, '罠だった！', '男が口笛を吹くと、路地の奥から衛兵が現れた。\n密告者だ――走って逃げるしかない！'); }
    haggle();
  }
  function haggle() {
    let price = o.price, pat = 3; const min = Math.round(o.price * (chosen.role === 'fake' ? .5 : .62 + Math.random() * .12));
    const box = document.createElement('div'); box.className = 'mgres'; el.querySelector('.mgbody').appendChild(box);
    const render2 = t => {
      const offers = [.6, .75, .9].map(r => Math.round(price * r)).concat([price]);
      box.innerHTML = `<b>値切る</b><p>${t}<br>言い値：<b>${price}F</b>　相手の我慢 ${'●'.repeat(pat)}${'○'.repeat(3 - pat)}　所持金 ${Math.round(p.money)}F</p><div class="mgch">${offers.map((v, j) => `<button class="btn ${j === 3 ? 'green' : ''}" data-v="${v}" ${p.money < v ? 'disabled' : ''}>${j === 3 ? `言い値の${v}Fで買う` : `${v}Fでどうだ`}</button>`).join('')}<button class="btn gray" data-v="x">やめる</button></div>`;
      box.querySelectorAll('button').forEach(b => b.onclick = () => { const v = b.dataset.v; if (v === 'x') { done = true; mgClose(); return cb({ cancel: true }); } offer(+v); });
    };
    const offer = v => {
      if (v >= min || v >= price) { done = true; box.remove(); const genuine = chosen.role === 'real'; return mgEnd(cb, { ok: true, genuine, paid: v, q: genuine ? clamp(.7 + (o.price - v) / o.price * .6, .7, 1) : .2 }, genuine ? '取引成立' : '取引成立……', `男は包みを押しつけ、闇に消えた。${v}Fを払った。${genuine ? '' : '\n（包みの紙が、妙に新しい気がする……）'}`); }
      pat--; if (pat <= 0) { done = true; box.remove(); return mgEnd(cb, { ok: false, leave: true }, '取引は流れた', '「話にならねえ」男は唾を吐いて去っていった。'); }
      price = Math.max(min, Math.round(price - (price - v) * .35)); render2(pick(['「冗談はよせ。命がけで運んだ品だぞ」', '「……そこまでは下げられねえ」', '「審問所に見つかりゃ俺は火あぶりだ。わかってるのか」']));
    };
    render2(`${chosen.hat}の男「金はあるんだろうな」`);
  }
  draw(); $s('.bksay').innerHTML = '倉庫の暗がりに、3人の男がそれぞれ包みを抱えて立っている。';
}

// ================= 宮廷の作法（パトロン・宮廷図書館） =================
const LORDS = [
  { name: 'ブルゴーニュ公', kind: 'duke', like: 'hawk' }, { name: 'ミラノのヴィスコンティ公', kind: 'duke', like: 'astro' }, { name: 'ボヘミア王', kind: 'king', like: 'relic' },
  { name: 'ナポリ王', kind: 'king', like: 'poem' }, { name: 'ケルン大司教', kind: 'prelate', like: 'relic' }, { name: 'マインツ大司教', kind: 'prelate', like: 'astro' },
  { name: 'シャンパーニュ伯夫人', kind: 'lady', like: 'music' }, { name: 'フランス王妃', kind: 'lady', like: 'poem' },
];
const GIFTS = { hawk: '鷹狩り用の刺繍の頭巾', astro: '金で縁取った天球図', relic: '聖人の遺品を収めた小箱', poem: '吟遊詩人の詩集の写本', music: '新しいモテットの楽譜' };
const LIKE_HINT = { hawk: '鷹狩りに夢中だ', astro: '星占いに凝っている', relic: '聖遺物を集めている', poem: '詩を好む', music: '音楽をこよなく愛する' };
function mgCourt(o, cb) {
  const L = o.lord, p = G.p, K = L.kind, secular = K !== 'prelate';
  const addr = { king: '陛下', duke: '殿下', prelate: '猊下', lady: '奥方さま' }, bow = { king: '片膝をつき、深く頭を垂れる', duke: '片膝をつき、深く頭を垂れる', prelate: '跪いて、指輪に口づけする', lady: '帽子を取り、深くお辞儀をする' };
  const gifts = shuf([L.like, ...shuf(Object.keys(GIFTS).filter(g => g !== L.like)).slice(0, 2)]);
  const jabP = clamp(.35 + p.stats.rhet / 140, .25, .9);
  const S = [
    { t: `大広間に通された。玉座には${L.name}。まずは礼をとる。`, c: shuf([[bow[K], 3], [bow[K === 'prelate' ? 'king' : 'prelate'], -1], ['立ったまま軽く会釈する', -2]]) },
    { t: `${L.name}「そなたが噂の学者か」――何とお呼びする？`, c: shuf([[`「${addr[K]}」`, 3], [`「${addr[K === 'king' ? 'duke' : 'king']}」`, -1], [`「${addr[K === 'prelate' ? 'lady' : 'prelate']}」`, -2]]) },
    { t: '献上品を差し出す。', c: gifts.map(g => [GIFTS[g], g === L.like ? 3 : 0]), hint: o.hints.includes('like') ? `（噂では、${L.name}は${LIKE_HINT[L.like]}）` : '' },
    { t: '宴に招かれた。長い卓のどこに座る？', c: shuf([['上座の近くに座る', -2], ['いちばん末の席に座る', 1], ['侍従に、どこに座るべきか尋ねる', 3]]) },
    { t: `${L.name}が話を振ってきた。`, c: shuf([['領地の繁栄と善政を讃える', secular ? 3 : 0], ['近ごろの神学の論争について意見を伺う', secular ? 0 : 3], ['よその宮廷の噂話をする', -2]]), hint: o.hints.includes('kind') ? (secular ? '（宮廷の人々いわく、難しい神学の話は退屈がられる）' : '（大司教は学問の話がお好きだという）') : '' },
    { t: '居並ぶ廷臣が嘲った。「学者どのは、剣より羽根ペンが重いと見える」', c: [[`機知で切り返す（弁論 ${pc(jabP)}）`, 'jab'], ['黙って微笑む', 1], ['声を荒らげて言い返す', -3]] },
  ];
  let i = 0, score = 0, done = false; const log2 = [];
  const el = mgOpen(`宮廷 ― ${L.name}`, o.mode === 'court' ? '王の図書館に入る許しを得る' : '研究の資金を出してもらう', `<div class="m2 m2court"><div class="ctL"><div class="cthall"></div><div class="ctsay parch"></div><div class="ctch"></div></div><div class="ctR"><b>寵愛</b><div class="ctfav"></div><div class="ctlog"></div></div></div>`);
  const $s = s => el.querySelector(s);
  function show(pre) {
    const s = S[i];
    $s('.cthall').innerHTML = `<div class="ctstep">${S.map((_, j) => `<i class="${j < i ? 'ok' : j === i ? 'on' : ''}"></i>`).join('')}</div>`;
    $s('.ctsay').innerHTML = (pre ? `<div class="ctpre">${pre}</div>` : '') + s.t + (s.hint ? `<br><small>${s.hint}</small>` : '');
    $s('.ctfav').innerHTML = m2bar(Math.max(0, score), 14, 'gold') + ` <small>${score}</small>`;
    $s('.ctch').innerHTML = s.c.map((c, j) => `<button class="btn" data-j="${j}">${c[0]}</button>`).join('');
    $s('.ctch').querySelectorAll('button').forEach(b => b.onclick = () => pickC(s.c[+b.dataset.j]));
    $s('.ctlog').innerHTML = log2.map(x => `<div>${x}</div>`).join('');
  }
  function pickC(c) {
    if (done) return; let v = c[1];
    if (v === 'jab') v = chance(jabP) ? 3 : -2;
    score += v; log2.push(`${c[0].replace(/（.*）/, '')}：${v > 0 ? '+' + v : v}`);
    const react = v >= 3 ? pick([`${L.name}は満足げにうなずいた。`, '広間に小さな感嘆の声が上がった。']) : v > 0 ? '悪くはない、という顔だ。' : v === 0 ? '反応は薄い。' : pick(['侍従が眉をひそめた。', '廷臣たちがくすくす笑った。']);
    i++;
    if (i >= S.length) { done = true; const ok = score >= 11; return mgEnd(cb, { ok, q: clamp(.5 + score / 36, .55, 1), score }, ok ? `${L.name}の寵愛を得た！` : '宮廷を退がった', ok ? (o.mode === 'court' ? `「よかろう、余の書庫を見ることを許す」\n（寵愛 ${score}）` : `「そなたの学問に、いくらか出してやろう」\n（寵愛 ${score}）`) : `${L.name}は扇で口もとを隠し、次の客を呼んだ。\n（寵愛 ${score}／11 必要）\n噂を集めて、好みを知っておくとよい。`); }
    show(react);
  }
  show();
}

// ================= 廃修道院（たいまつ・碑文・地下の棺） =================
const RUIN_ROOMS = { cloister: ['回廊', ['chapel', 'refectory', 'chapter', 'scriptorium']], chapel: ['礼拝堂', ['cloister', 'tower', 'stairs']], refectory: ['食堂', ['cloister', 'kitchen']], kitchen: ['厨房', ['refectory']], chapter: ['参事会室', ['cloister']], scriptorium: ['写字室', ['cloister', 'tower']], tower: ['鐘楼', ['chapel', 'scriptorium']], stairs: ['地下への階段', ['chapel', 'crypt']], crypt: ['地下墓所', ['stairs']] };
const RUIN_DESC = { cloister: '崩れた柱の間を風が抜ける。中庭は草に埋もれている。', chapel: '屋根の落ちた礼拝堂。祭壇の奥に下へ続く暗がりがある。', refectory: '長い食卓が朽ちて倒れている。壁に何か刻まれているようだ。', kitchen: '大きな竈。鍋がひとつ転がっている。', chapter: '修道士たちが集った部屋。石の腰掛けが壁に沿って並ぶ。', scriptorium: '書見台が並んでいた部屋。インク壺の跡が残る。', tower: '鐘はもうない。登ると遠くまで見渡せる。', stairs: '湿った石段が闇の底へ続いている。', crypt: '低い天井の下に、石の棺が西から東へ五つ並んでいる。' };
function mgRuin(o, cb) {
  const p = G.p, E = ['十字', '鍵', '百合', '獅子', '貝'];
  let emb, t, clues;
  for (let at = 0; at < 200; at++) {
    emb = shuf(E); t = Math.floor(Math.random() * 5); const pos = e => emb.indexOf(e);
    const all = [];
    E.forEach(e => { if (emb[t] !== e) all.push([`院長の棺に${e}の印はない`, c => emb[c] !== e]); if (Math.abs(t - pos(e)) === 1) all.push([`院長は${e}の印の棺の隣に眠る`, c => Math.abs(c - pos(e)) === 1]); if (t < pos(e)) all.push([`院長は${e}の印より西に眠る`, c => c < pos(e)]); if (t > pos(e)) all.push([`院長は${e}の印より東に眠る`, c => c > pos(e)]); });
    if (t !== 0 && t !== 4) all.push(['院長は端には眠っていない', c => c !== 0 && c !== 4]);
    all.push([(t % 2 === 0 ? '院長の棺は、西から数えて奇数番目' : '院長の棺は、西から数えて偶数番目'), c => c % 2 === t % 2]);
    clues = []; let cand = [0, 1, 2, 3, 4];
    for (const cl of shuf(all)) { const nc = cand.filter(cl[1]); if (nc.length < cand.length) { clues.push(cl[0]); cand = nc; } if (cand.length === 1) break; }
    if (cand.length === 1 && clues.length >= 3 && clues.length <= 4) break;
  }
  const spots = shuf(['refectory', 'kitchen', 'chapter', 'scriptorium', 'tower', 'cloister']);
  const insc = {}; clues.forEach((c, j) => insc[spots[j]] = c);
  const DECOY = ['「主よ、この家に平安を」', '「沈黙は修道士の宝」', '「ここで食する者は、まず祈れ」'];
  spots.slice(clues.length).forEach((s, j) => insc[s] = DECOY[j % 3]);
  let room = 'cloister', torch = 14 + Math.floor(p.stats.obs / 20), found = [], looked = {}, opened = {}, done = false, hurt = 0;
  const el = mgOpen(`${o.name}`, `地下に眠る院長の棺に「${o.item}」が納められているという`, `<div class="m2 m2ruin"><div class="ruL"><div class="ruimg"></div><div class="rusay parch"></div><div class="rubtn"></div></div><div class="ruR"><b>たいまつ</b><div class="rutorch"></div><b>書き留めた碑文</b><div class="runote"></div><small>部屋を移る・調べるたびに、たいまつが減る。<br>地下の棺は五つ。碑文から院長の棺を突き止めよ。</small></div></div>`);
  const $s = s => el.querySelector(s);
  function draw(msg) {
    const R = RUIN_ROOMS[room];
    $s('.ruimg').innerHTML = room === 'crypt' ? `<div class="rucof">${emb.map((e, j) => `<button class="cof ${opened[j] ? 'op' : ''}" data-c="${j}" ${opened[j] ? 'disabled' : ''}><span>${{ 十字: '✝', 鍵: '⚷', 百合: '⚜', 獅子: '♌', 貝: '🐚' }[e]}</span><small>${e}</small><i>${j === 0 ? '西' : j === 4 ? '東' : ''}</i></button>`).join('')}</div>` : `<div class="ruroom r-${room}"><b>${R[0]}</b></div>`;
    $s('.rusay').innerHTML = (msg ? msg + '<br>' : '') + RUIN_DESC[room];
    $s('.rubtn').innerHTML = (room !== 'crypt' && insc[room] && !looked[room] ? `<button class="btn green" data-x="look">壁の碑文を調べる</button>` : '') + R[1].map(r => `<button class="btn" data-g="${r}">${RUIN_ROOMS[r][0]}へ</button>`).join('') + `<button class="btn gray" data-x="out">引き返す</button>`;
    $s('.rutorch').innerHTML = m2bar(torch, 20, 'fire') + ` ${torch}`;
    $s('.runote').innerHTML = found.length ? found.map(x => `<div>・${x}</div>`).join('') : '<div class="dim">まだない</div>';
    el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { room = b.dataset.g; burn(1, ''); });
    el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => openC(+b.dataset.c));
    const lk = el.querySelector('[data-x="look"]'); if (lk) lk.onclick = () => { looked[room] = true; const c = insc[room]; if (!DECOY.includes(c)) found.push(c); burn(1, `苔をこすり落とすと、文字が現れた。<br><b>「${c.replace(/^「|」$/g, '')}」</b>`); };
    el.querySelector('[data-x="out"]').onclick = () => { done = true; mgEnd(cb, { ok: false, hurt, out: true }, '廃墟を出た', '今日はここまでにしよう。'); };
  }
  function burn(n, msg) { torch -= n; if (torch <= 0) { done = true; return mgEnd(cb, { ok: false, hurt }, 'たいまつが燃え尽きた', '闇の中、壁を手探りしてなんとか外へ出た。'); } draw(msg); }
  function openC(j) {
    if (done) return; opened[j] = true;
    if (j === t) { done = true; const q = clamp(.55 + torch / 40 + (Object.keys(opened).length === 1 ? .15 : 0), .55, 1); return mgEnd(cb, { ok: true, q, hurt }, '院長の棺だ！', `重い蓋をずらすと、油布に包まれた「${o.item}」があった。`); }
    hurt += 4; burn(3, '<b class="red">ちがう棺だ。</b>淀んだ空気にむせ、たいまつも消えかけた。（健康-4）');
  }
  draw('崩れた門をくぐった。');
}

// ================= 証人の見分け =================
const WTR = { beard: ['白く長いひげ', '短く刈ったひげ', 'ひげがない'], habit: ['黒い修道服', '茶色の修道服', '白い修道服'], mark: ['杖をついている', '片目が白く濁っている', '額に古い傷がある'] };
function mgLineup(o, cb) {
  const known = o.known;
  const el = mgOpen('老修道士たち', '聞き込みでわかった特徴の人を見つける', `<div class="m2 m2line"><div class="lnclue parch"><b>わかっている特徴</b>${['beard', 'habit', 'mark'].map((k, j) => `<div>${j < known ? '・' + WTR[k][o.t[j]] : '・？？？（聞き込みが足りない）'}</div>`).join('')}</div><div class="lnmen">${o.cands.map((c, j) => o.out.includes(j) ? `<div class="lnman out">（もう話した）</div>` : `<div class="lnman"><div>${monkSVG(c)}</div><div>${WTR.beard[c[0]]}</div><div>${WTR.habit[c[1]]}</div><div>${WTR.mark[c[2]]}</div><button class="btn sm green" data-j="${j}">この人に尋ねる</button></div>`).join('')}</div></div>`);
  function monkSVG(c) { const hab = ['#1e1e24', '#6a4a2b', '#ece6d6'][c[1]]; return `<svg viewBox="0 0 60 90" width="60" height="90"><path d="M10 90 Q12 40 30 38 Q48 40 50 90Z" fill="${hab}"/><circle cx="30" cy="26" r="11" fill="#d8b088"/>${c[0] === 0 ? '<path d="M20 30 Q30 56 40 30Z" fill="#f0f0f0"/>' : c[0] === 1 ? '<path d="M21 30 Q30 40 39 30Z" fill="#8a8a8a"/>' : ''}${c[2] === 0 ? '<rect x="50" y="40" width="3" height="50" fill="#7a5a30"/>' : c[2] === 1 ? '<circle cx="34" cy="24" r="2.5" fill="#f4f4f4"/>' : '<path d="M24 18 L32 21" stroke="#a04030" stroke-width="2"/>'}</svg>`; }
  el.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { const j = +b.dataset.j, ok = o.cands[j].every((v, k) => v === o.t[k]); mgEnd(cb, { ok, j }, ok ? 'この人だ！' : '人違いだった', ok ? '老修道士はしばらく黙り、やがて言った。\n「……あの写本のことか。よかろう、話そう」' : '「わしは何も知らん。帰ってくれ」\n機嫌を損ねてしまった。'); });
}

// ================= 巡礼路 =================
function mgRoad(o, cb) {
  const p = G.p, gp = typeof guardPower === 'function' ? guardPower() : 0;
  const ENC = {
    bandit: { t: '森の切り通しで、盗賊が三人、道をふさいだ。「荷を置いていけ」', c: [['戦う', clamp(.25 + p.health / 400 + gp / 60, .15, .9), '盗賊を追い払った！', '斬りつけられた。（健康-15）', { hp: 15 }], ['金を払う（10F）', 1, '盗賊は金を数え、道をあけた。', '', { money: 10, pay: 10 }], ['逃げる', clamp(.4 + (p.horse ? .3 : 0), .2, .85), '茂みに飛び込み、逃げ切った。', '追いつかれて荷を探られた。（12F奪われた）', { money: 12 }], ['巡礼の身だと説く', clamp(.25 + p.stats.faith / 150 + p.stats.rhet / 300, .15, .85), '「……巡礼から盗るのは縁起が悪い」盗賊は去った。', '「説教は聞き飽きた」殴られた。（健康-8）', { hp: 8 }]] },
    wolf: { t: '日が暮れた。遠くで狼の遠吠えが聞こえる。', c: [['火を焚いて夜を明かす', .75, '火のそばで夜を越した。', '火が消え、一晩じゅう震えていた。（健康-6）', { hp: 6 }], ['夜通し歩いて村を目指す', .5, '夜明け前に村にたどり着いた。', '狼に追われて転んだ。（健康-10）', { hp: 10 }]] },
    river: { t: '雨で川があふれ、橋が流されている。', c: [['浅瀬を渡る', clamp(.45 + p.health / 300, .3, .85), 'ずぶ濡れになったが渡りきった。', '流されかけた。（健康-10）', { hp: 10 }], ['渡し舟に乗る（6F）', 1, '渡し守が向こう岸まで運んでくれた。', '', { pay: 6 }], ['水が引くのを待つ', 1, '一日待つと水が引いた。（時間がかかった）', '', { slow: 1 }]] },
    toll: { t: '騎士が関所を設け、通行料を求めてきた。「20フローリンだ」', c: [['払う（20F）', 1, '騎士は鷹揚にうなずいた。', '', { pay: 20 }], ['巡礼は通行料を免れるはずだと論じる', clamp(.3 + p.stats.auth / 150, .2, .85), '「……教会法を持ち出すか。通れ」', '「生意気な」一晩、牢に入れられた。（健康-5）', { hp: 5 }], ['山道へ回り道する', .7, '険しい山道を越えた。', '道に迷った。（健康-8）', { hp: 8 }]] },
    sick: { t: '道ばたに病んだ巡礼が倒れている。', c: [['介抱して村まで運ぶ', 1, '巡礼は涙を流して礼を言い、隠者の庵への近道を教えてくれた。', '', { faith: 1, help: 1 }], ['祈りを捧げて先を急ぐ', 1, '心が少し痛んだ。', '', {}]] },
  };
  const order = ['bandit', ...shuf(['wolf', 'river', 'toll', 'sick']).slice(0, 2)];
  let k = 0, fails = 0, hp = 0, money = 0, done = false, faith = 0;
  const el = mgOpen('巡礼路', `隠者${o.hermit}の庵へ。「${o.item}」を託された書簡があるという`, `<div class="m2 m2road"><div class="rdmap"></div><div class="rdsay parch"></div><div class="rdch"></div><div class="rdst"></div></div>`);
  const $s = s => el.querySelector(s);
  function show(pre) {
    const e = ENC[order[k]];
    $s('.rdmap').innerHTML = `<div class="rdpath">${order.map((_, j) => `<i class="${j < k ? 'ok' : j === k ? 'on' : ''}"></i>`).join('<span></span>')}<span></span><b>⛪</b></div>`;
    $s('.rdsay').innerHTML = (pre ? `<div class="ctpre">${pre}</div>` : '') + e.t;
    $s('.rdch').innerHTML = e.c.map((c, j) => `<button class="btn" data-j="${j}" ${c[4].pay && p.money - money < c[4].pay ? 'disabled' : ''}>${c[0]}${c[1] < 1 ? `（${pc(c[1])}）` : ''}</button>`).join('');
    $s('.rdst').innerHTML = `失った健康 ${hp}　使ったお金 ${money}F　危機 ${'✖'.repeat(fails)}${'・'.repeat(3 - fails)}`;
    $s('.rdch').querySelectorAll('button').forEach(b => b.onclick = () => choose(e.c[+b.dataset.j]));
  }
  function choose(c) {
    if (done) return; const ok = chance(c[1]), x = c[4]; let msg;
    if (x.pay) money += x.pay; if (x.faith) faith += x.faith;
    if (ok) msg = c[2]; else { msg = `<b class="red">${c[3]}</b>`; hp += x.hp || 0; money += x.money ? Math.min(x.money, Math.max(0, p.money - money)) : 0; fails++; }
    if (x.help) order.length = Math.min(order.length, k + 1);
    k++;
    if (fails >= 3 || p.health - hp <= 10) { done = true; return mgEnd(cb, { ok: false, hp, money, faith }, '引き返した', `これ以上は進めない。\n（健康-${hp}・${money}F）`); }
    if (k >= order.length) { done = true; return mgEnd(cb, { ok: true, q: clamp(.95 - fails * .15 - hp / 100, .5, 1), hp, money, faith }, '隠者の庵に着いた！', `${msg.replace(/<[^>]+>/g, '')}\n\n隠者${o.hermit}は長旅をねぎらい、古い書簡の束を差し出した。\n「これを託されて四十年。ようやく渡す相手が来た」`); }
    show(msg);
  }
  show();
}

// ================= 競売 =================
function mgAuction(o, cb) {
  const p = G.p, bid = [{ n: o.rival, max: o.rmax, out: false }, { n: pick(['フィレンツェの商人', '司教の代理人', 'ヴェネツィアの収集家']), max: Math.round(o.rmax * (.6 + Math.random() * .3)), out: false }];
  let price = o.start, lead = '競売人', done = false, jabbed = false;
  const el = mgOpen('写本の競売', `「${o.item}」`, `<div class="m2 m2auc"><div class="auL"><div class="auprice"></div><div class="aulog"></div></div><div class="auR"><div class="aubtn"></div><div class="dim">所持金を超えては競れない。<br>相手の懐具合は顔色でしか読めない。</div></div></div>`);
  const $s = s => el.querySelector(s); const addLog = t => $s('.aulog').insertAdjacentHTML('afterbegin', `<div>${t}</div>`);
  function draw() {
    $s('.auprice').innerHTML = `<small>いまの値</small><b>${price}F</b><span>最高値：${lead}</span><div class="aubid">${bid.map(b => `<div>${b.n}：${b.out ? '降りた' : b.max - price > 15 ? '余裕の顔' : b.max - price > 5 ? '考えこんでいる' : '額に汗'}</div>`).join('')}</div><small>所持金 ${Math.round(p.money)}F</small>`;
    const can = v => lead !== 'あなた' && p.money >= price + v;
    $s('.aubtn').innerHTML = [2, 5, 10].map(v => `<button class="btn green" data-v="${v}" ${can(v) ? '' : 'disabled'}>＋${v}F（${price + v}F）</button>`).join('') + `<button class="btn" data-x="jab" ${jabbed ? 'disabled' : ''}>${o.rival}を牽制する（弁論 ${pc(clamp(.3 + p.stats.rhet / 150, .2, .85))}）</button><button class="btn gray" data-x="drop">降りる</button>`;
    el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => raise(+b.dataset.v));
    el.querySelector('[data-x="jab"]').onclick = () => { jabbed = true; if (chance(clamp(.3 + p.stats.rhet / 150, .2, .85))) { bid[0].max = Math.round(bid[0].max * .75); addLog(`「${o.rival}どのは、その写本を読めるのですかな？」――会場が笑い、${o.rival}は顔を赤くした。`); } else addLog('牽制は空振りに終わった。'); draw(); };
    el.querySelector('[data-x="drop"]').onclick = () => { done = true; const w = bid.filter(b => !b.out).sort((a, b) => b.max - a.max)[0]; mgEnd(cb, { ok: false, winner: w.n }, '降りた', `「${o.item}」は${w.n}が${Math.min(w.max, price + 5)}Fで落札した。`); };
  }
  function raise(v) {
    if (done) return; price += v; lead = 'あなた'; addLog(`あなた：${price}F`);
    for (const b of bid) { if (b.out) continue; if (b.max >= price + 2) { const inc = Math.min(b.max - price, 2 + Math.floor(Math.random() * 4)); price += inc; lead = b.n; addLog(`${b.n}：${price}F`); } else { b.out = true; addLog(`${b.n}は首を振って降りた。`); } }
    if (bid.every(b => b.out)) { done = true; return mgEnd(cb, { ok: true, paid: price, q: clamp(.95 - (price - o.start) / 120, .65, 1) }, '落札した！', `「${price}フローリン、ほかには？……落札！」\n${o.rival}が悔しそうにこちらをにらんでいる。`); }
    draw();
  }
  draw(); addLog(`競売人「${o.start}フローリンから始めます」`);
}

// ================= 月食の観測 =================
function mgEclipse(o, cb) {
  const Wc = 600, Hc = 360, mx = 300, my = 170, r = 60, Rs = 110, v = 22, x0 = mx - Rs - r - 70;
  const T = [0, 1, 2, 3].map(j => [mx - Rs - r, mx - Rs + r, mx + Rs - r, mx + Rs + r][j]).map(sx => (sx - x0) / v);
  const NAMES = ['欠け始め', '皆既の始まり', '皆既の終わり', '欠け終わり'];
  let t = 0, rec = [], done = false;
  const el = mgOpen('月食の観測', '影が月にかかる4つの瞬間を、水時計で記録する', `<div class="m2 mgobs"><canvas width="${Wc}" height="${Hc}"></canvas><div class="mgside"><b>記録する瞬間</b><div class="ecl"></div><button class="btn green ecbtn">いまだ！（スペース）</button><p class="dim">地球の影が左から月にかかる。<br>①影が月に触れた時 ②月が全部影に入った時 ③影から出始めた時 ④影から完全に抜けた時。<br>早すぎても遅すぎても記録がずれる。</p></div></div>`);
  const cv = el.querySelector('canvas'), X = cv.getContext('2d'), lst = el.querySelector('.ecl');
  const stars = [...Array(90)].map(() => [Math.random() * Wc, Math.random() * Hc, Math.random() * 1.3 + .2]);
  const updL = () => lst.innerHTML = NAMES.map((n, j) => `<div>${j + 1}. ${n}：${rec[j] === undefined ? '…' : `<b class="${Math.abs(rec[j]) < 1.2 ? 'ok' : Math.abs(rec[j]) < 2.5 ? '' : 'red'}">${Math.abs(rec[j]) < 1.2 ? 'ぴたり' : Math.abs(rec[j]) < 2.5 ? 'まずまず' : 'ずれた'}</b>`}</div>`).join('');
  updL();
  const mark = () => { if (done || rec.length >= 4) return; const j = rec.length; rec.push(t - T[j]); updL(); if (rec.length >= 4) finish(); };
  const kd = e => { if (e.key === ' ') { e.preventDefault(); e.stopImmediatePropagation(); mark(); } };
  el.querySelector('.ecbtn').onclick = mark; addEventListener('keydown', kd, true);
  let raf, last = performance.now();
  MG.cleanup = () => { cancelAnimationFrame(raf); removeEventListener('keydown', kd, true); };
  function finish() { if (done) return; done = true; const good = rec.filter(e => Math.abs(e) < 2.5).length, sharp = rec.filter(e => Math.abs(e) < 1.2).length; const ok = good >= 3; mgEnd(cb, { ok, q: clamp(.45 + sharp * .12 + good * .04, .5, 1) }, ok ? '月食を記録した！' : '記録がずれてしまった', ok ? `4つの瞬間のうち${good}つを正しく記録した。\n影の縁は丸い――大地が球である証だ。` : `正しく記録できたのは${good}つだけ。`); }
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    if (!done && t > T[3] + 4) { while (rec.length < 4) rec.push(99); updL(); finish(); }
    X.fillStyle = '#05061a'; X.fillRect(0, 0, Wc, Hc); stars.forEach(([x, y, m]) => { X.fillStyle = 'rgba(230,230,255,.8)'; X.fillRect(x, y, m, m); });
    const sx = x0 + t * v, d = Math.abs(sx - mx), tot = d <= Rs - r;
    X.save(); X.beginPath(); X.arc(mx, my, r, 0, 7); X.clip();
    X.fillStyle = tot ? '#9a3a22' : '#f4ecd0'; X.fillRect(mx - r, my - r, r * 2, r * 2);
    X.fillStyle = 'rgba(80,20,10,.82)'; X.beginPath(); X.arc(sx, my, Rs, 0, 7); X.fill();
    X.fillStyle = 'rgba(0,0,0,.25)'; X.beginPath(); X.arc(sx, my, Rs + 8, 0, 7); X.fill();
    X.restore();
    X.fillStyle = '#0a0a10'; X.beginPath(); X.moveTo(0, Hc); for (let x = 0; x <= Wc; x += 20) X.lineTo(x, Hc - 24 - Math.sin(x * .04) * 6 - (x > 80 && x < 120 ? 50 : 0)); X.lineTo(Wc, Hc); X.fill();
    // 水時計
    X.fillStyle = '#2a3a5a'; X.fillRect(Wc - 60, 30, 30, 120); X.fillStyle = '#6ab0e0'; const lv = clamp(t / (T[3] + 4), 0, 1); X.fillRect(Wc - 58, 148 - lv * 116, 26, lv * 116); X.fillStyle = '#ffe8b0'; X.font = '12px sans-serif'; X.fillText('水時計', Wc - 64, 166);
    if (!done) raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
}

// ================= 薬草の見分け =================
const HERBS = [
  { n: 'ノラニンジン', leaf: '細かく裂けた葉', flower: '白い小花の傘', stem: '毛の生えた茎', smell: '人参の香り', twin: { n: 'ドクニンジン', stem: '赤紫の斑点のある茎', smell: 'ネズミのような悪臭' } },
  { n: 'カモミール', leaf: '糸のように細い葉', flower: '白い花びらに黄色の芯', stem: '細い茎', smell: '林檎の甘い香り', twin: { n: 'イヌカミツレ', smell: '鼻をつく嫌な臭い' } },
  { n: 'ラムソン（野のにんにく）', leaf: 'つややかな細長い葉', flower: '白い星形の花', stem: '三角の茎', smell: 'にんにくの匂い', twin: { n: 'スズラン', flower: '白い鈴形の花', stem: '丸い茎', smell: '匂いがない' } },
  { n: 'セージ', leaf: 'うぶ毛のある楕円の葉', flower: '紫の唇形の花', stem: '四角い茎', smell: 'すっとする香り', twin: { n: 'ジギタリス', flower: '紫の釣鐘形の花', stem: '丸い茎', smell: '草の匂いだけ' } },
  { n: 'ヨモギ', leaf: '裏が白く裂けた葉', flower: '目立たない黄緑の花', stem: '赤みのある茎', smell: '甘く苦い香り', twin: { n: 'トリカブト', leaf: '手のひら状に裂けた葉', flower: '青紫の兜形の花', smell: '匂いがない' } },
];
function herbSVG(h) {
  const fc = /青紫/.test(h.flower) ? '#5a4ac8' : /紫/.test(h.flower) ? '#9a5ac8' : /黄緑/.test(h.flower) ? '#b8c860' : '#f6f4ea';
  const sc = /斑点/.test(h.stem) ? '#4a7a3a' : /赤/.test(h.stem) ? '#8a5a3a' : '#4a7a3a';
  let lf = '', fl = '';
  for (let j = 0; j < 3; j++) { const y = 70 - j * 16, s = j % 2 ? 1 : -1; lf += /裂け|糸/.test(h.leaf) ? `<path d="M30 ${y} l${s * 16} -6 M30 ${y} l${s * 12} -12 M${30 + s * 8} ${y - 3} l${s * 4} -8" stroke="#5a9a4a" stroke-width="2"/>` : /細長/.test(h.leaf) ? `<ellipse cx="${30 + s * 12}" cy="${y - 4}" rx="13" ry="3.5" fill="#4a9a4a" transform="rotate(${s * -25} ${30 + s * 12} ${y - 4})"/>` : `<ellipse cx="${30 + s * 10}" cy="${y - 4}" rx="9" ry="6" fill="${/うぶ毛/.test(h.leaf) ? '#8aa88a' : '#4a8a4a'}"/>`; }
  if (/傘/.test(h.flower)) fl = [...Array(7)].map((_, j) => `<circle cx="${18 + j * 4}" cy="${16 + Math.abs(j - 3)}" r="2.5" fill="${fc}"/>`).join('');
  else if (/鈴|釣鐘|兜/.test(h.flower)) fl = [0, 1, 2, 3].map(j => `<path d="M${33 + (j % 2) * 4} ${12 + j * 8} q5 0 5 6 h-10 q0 -6 5 -6z" fill="${fc}"/>`).join('');
  else if (/芯/.test(h.flower)) fl = `<circle cx="30" cy="16" r="9" fill="${fc}"/><circle cx="30" cy="16" r="4" fill="#e8c030"/>`;
  else if (/星/.test(h.flower)) fl = [0, 1, 2].map(j => `<text x="${20 + j * 8}" y="${20 - (j % 2) * 5}" font-size="10" fill="${fc}">✶</text>`).join('');
  else fl = `<rect x="27" y="8" width="6" height="16" rx="3" fill="${fc}"/>`;
  const spots = /斑点/.test(h.stem) ? [30, 44, 58, 72].map(y => `<circle cx="30" cy="${y}" r="1.6" fill="#8a2a5a"/>`).join('') : '';
  return `<svg viewBox="0 0 60 90" width="70" height="104"><path d="M30 88 L30 18" stroke="${sc}" stroke-width="3"/>${spots}${lf}${fl}</svg>`;
}
function mgHerb(o, cb) {
  const pairs = shuf(HERBS), tg = pairs.slice(0, 3), fill = pairs.slice(3);
  const plants = shuf([...tg.map(h => ({ ...h, kind: 'ok' })), ...tg.map(h => ({ ...h, ...h.twin, kind: 'poison', of: h.n })), ...fill.map(h => ({ ...h, kind: 'other' }))]);
  let sniffs = 4, got = 0, bad = 0, poison = 0, done = false;
  const el = mgOpen('薬草を摘む', '本草書の記述と同じ草を3種。そっくりな毒草に気をつけて', `<div class="m2 m2herb"><div class="hbbook parch"><b>本草書より</b>${tg.map(h => `<div class="hbent"><b>${h.n}</b>：${h.leaf}、${h.flower}、${h.stem}。${h.smell}がする。</div>`).join('')}<small>※毒草は姿がよく似ている。匂いは嗅いでみないとわからない。</small></div><div class="hbfield"></div><div class="hbst"></div></div>`);
  const $s = s => el.querySelector(s);
  function draw(msg) {
    $s('.hbfield').innerHTML = plants.map((h, j) => `<div class="hbp ${h.picked ? 'pk ' + h.kind : ''}">${herbSVG(h)}<div><small>${h.leaf}<br>${h.flower}<br>${h.stem}<br>匂い：${h.sniffed || h.picked ? h.smell : '？'}</small></div>${h.picked ? `<b>${h.n}</b>` : `<div class="hbb"><button class="btn sm" data-s="${j}" ${sniffs && !h.sniffed ? '' : 'disabled'}>嗅ぐ</button><button class="btn sm green" data-p="${j}">摘む</button></div>`}</div>`).join('');
    $s('.hbst').innerHTML = `${msg ? msg + '　' : ''}摘んだ薬草 ${got}/3　嗅げる回数 ${sniffs}　しくじり ${'✖'.repeat(poison)}${'・'.repeat(2 - poison)}`;
    el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const h = plants[+b.dataset.s]; h.sniffed = true; sniffs--; draw(`${h.smell}がする。`); });
    el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => pickH(plants[+b.dataset.p]));
  }
  function pickH(h) {
    if (done) return; h.picked = true; let msg;
    if (h.kind === 'ok') { got++; msg = `<b class="ok">${h.n}だ。</b>`; }
    else if (h.kind === 'poison') { poison++; msg = `<b class="red">${h.n}だ！ 毒草だ。指がしびれる……（健康-6）</b>`; }
    else { bad++; msg = `${h.n}。今回の処方には要らない。`; }
    if (got >= 3) { done = true; return mgEnd(cb, { ok: true, poison, q: clamp(.95 - poison * .2 - bad * .05, .5, 1) }, '薬草がそろった！', '本草書の処方どおりに煎じて、効きめを確かめた。'); }
    if (poison >= 2) { done = true; return mgEnd(cb, { ok: false, poison }, '毒にあたった', '手がしびれて、もう摘めない。宿で休もう。'); }
    draw(msg);
  }
  draw();
}

// ================= 夜の解剖 =================
const GALEN = [
  { o: 'liver', t: '肝臓は五つの葉に分かれている', ok: false, s: '肝臓は大きなひと塊で、はっきり分かれているのは左右の二つほどだ。' },
  { o: 'jaw', t: '下顎の骨は左右二つの骨からなる', ok: false, s: '下顎はひとつの骨だ。どこにも継ぎ目がない。' },
  { o: 'heart', t: '心臓の左右を隔てる壁には、血の通る見えない孔がある', ok: false, s: '隔壁は厚い。細い針で探っても、通り抜ける孔はない。' },
  { o: 'brain', t: '脳の底には、細い血管の網「奇網」がある', ok: false, s: '脳の底を探しても、網のようなものはない。……あれは牛や羊の話では？' },
  { o: 'sternum', t: '胸骨は七つの骨からなる', ok: false, s: '胸骨ははっきり三つの部分にしか分かれていない。' },
  { o: 'kidney', t: '腎臓は左右に一つずつある', ok: true, s: '腎臓は左右に一つずつ。書物どおりだ。（右が少し低い）' },
  { o: 'lung', t: '肺は左右に分かれ、左のほうが小さい', ok: true, s: '肺は左右に分かれ、心臓のある左のほうが小さい。書物どおりだ。' },
];
const ORG = { lung: ['肺', 150, 160, 0, 0], brain: ['脳', 150, 38, 26, 18], jaw: ['下顎', 150, 84, 20, 8], sternum: ['胸骨', 150, 152, 9, 34], heart: ['心臓', 172, 178, 15, 14], liver: ['肝臓', 128, 228, 32, 16], kidney: ['腎臓', 150, 268, 44, 11] };
function mgDissect(o, cb) {
  const p = G.p, cl = shuf([...shuf(GALEN.filter(g => !g.ok)).slice(0, 3), pick(GALEN.filter(g => g.ok))]);
  let cand = 3 + (p.stats.obs >= 45 ? 1 : 0); const seen = {}, ans = {}; let done = false;
  const el = mgOpen('夜の解剖', 'ガレノスの書物と、目の前の体を見比べる', `<div class="m2 m2dis"><div class="dsL"><svg viewBox="0 0 300 330" width="300" height="330" class="dsbody"></svg><div class="dscand"></div></div><div class="dsR"><b>ガレノスの書いたこと</b><div class="dscl"></div><button class="btn green dsgo">見比べた結果をまとめる</button></div></div>`);
  const $s = s => el.querySelector(s);
  function draw(msg) {
    $s('.dsbody').innerHTML = `<rect width="300" height="330" fill="#2a2018"/><ellipse cx="150" cy="45" rx="34" ry="40" fill="#d8b898"/><rect x="138" y="82" width="24" height="18" fill="#d8b898"/><path d="M80 100 Q150 90 220 100 L210 300 Q150 316 90 300Z" fill="#d8b898"/>` +
      Object.entries(ORG).map(([k, [n, x, y, w, h]]) => `<g class="org ${seen[k] ? 'seen' : ''}" data-o="${k}">${k === 'lung' ? '<ellipse cx="112" cy="160" rx="30" ry="40" fill="#c88080"/><ellipse cx="188" cy="160" rx="30" ry="40" fill="#c88080"/><text x="105" y="150" text-anchor="middle" font-size="12" fill="#fff">肺</text><text x="195" y="150" text-anchor="middle" font-size="12" fill="#fff">肺</text>' : `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${{ brain: '#e0a8a0', jaw: '#e8e0c8', sternum: '#f0e8d0', heart: '#a02a2a', liver: '#7a2a20', kidney: '#8a3a30' }[k]}"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" fill="${k === 'jaw' || k === 'sternum' ? '#3a2a1a' : '#fff'}" ${k === 'sternum' ? 'writing-mode="tb"' : ''}>${n}</text>`}</g>`).join('');
    $s('.dscand').innerHTML = `${msg ? `<div class="parch">${msg}</div>` : ''}ろうそく ${'🕯'.repeat(cand)}（調べるたびに1本）`;
    el.querySelectorAll('.org').forEach(g => g.onclick = () => { const k = g.dataset.o; if (seen[k]) return; if (cand <= 0) return toast('ろうそくが尽きた。あとは記憶で判断するしかない。'); cand--; const G2 = GALEN.find(x => x.o === k); seen[k] = G2.s; draw(`<b>${ORG[k][0]}</b>：${G2.s}`); });
    $s('.dscl').innerHTML = cl.map((c, j) => `<div class="dsx"><div>「${c.t}」${seen[c.o] ? `<small>→ 見た：${seen[c.o]}</small>` : ''}</div><div><button class="btn sm ${ans[j] === true ? 'on' : ''}" data-a="${j}|1">書物どおり</button><button class="btn sm ${ans[j] === false ? 'on' : ''}" data-a="${j}|0">書物とちがう</button></div></div>`).join('');
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const [j, v] = b.dataset.a.split('|'); ans[j] = v === '1'; draw(); });
  }
  $s('.dsgo').onclick = () => {
    if (done) return; if (Object.keys(ans).length < cl.length) return toast('すべての記述について判断しよう。');
    done = true; const right = cl.filter((c, j) => ans[j] === c.ok).length, ok = right >= 3;
    mgEnd(cb, { ok, q: clamp(.4 + right * .15, .5, 1) }, ok ? '所見をまとめた！' : '判断を誤った', `${cl.length}つの記述のうち${right}つを正しく見極めた。${ok ? '\n千年続いた権威にも、誤りがある――。' : '\nこのままでは笑い者だ。'}`);
  };
  draw();
}

// ================= 暗号解読 =================
const CIPHERS = [
  { la: 'LIBER LATET SUB ALTARI', jp: '書は祭壇の下に隠れている', place: '大聖堂の祭壇の下' },
  { la: 'QUAERE IN TURRE ORIENTALI', jp: '東の塔を探せ', place: '東の塔' },
  { la: 'CODEX IACET IN CRYPTA', jp: '写本は地下墓所に横たわる', place: '教会の地下墓所' },
  { la: 'SUB IMAGINE SANCTI PETRI', jp: '聖ペトロ像の下に', place: '聖ペトロ像の台座' },
  { la: 'IN ARCA CUM SIGNO LILII', jp: '百合の印の箱の中に', place: '聖具室の百合の印の箱' },
];
function mgCipher(o, cb) {
  const C = CIPHERS[o.ph % CIPHERS.length], dbl = o.i >= 4, R = Math.random, plain = C.la + ' FRATER';
  const k1 = 3 + Math.floor(R() * 20), k2 = dbl ? 3 + Math.floor(R() * 20) : k1;
  const enc = (s, a, b) => { let n = 0; return s.split('').map(ch => { if (ch === ' ') return ch; const k = n++ % 2 ? b : a; return String.fromCharCode((ch.charCodeAt(0) - 65 + k) % 26 + 65); }).join(''); };
  const ct = enc(plain, k1, k2); let s1 = 0, s2 = 0, tries = 3, done = false;
  const el = mgOpen('暗号の手紙', dbl ? '二重の暗号：1文字おきにずらし方が違う' : '文字を同じだけずらしてある', `<div class="m2 m2ci"><div class="cict"><small>暗号文</small><b>${ct}</b></div><div class="cidial"></div><div class="cipt"><small>解いた文</small><b></b></div><div class="cihint parch">手がかり：手紙の最後は送り主の署名「<b>FRATER</b>（兄弟）」で終わるはずだ。${dbl ? '<br>1文字目・3文字目…（奇数番目）は円盤Ⅰ、2文字目・4文字目…は円盤Ⅱでもどす。空白は数えない。' : ''}</div><div class="cibtn"><button class="btn green cigo">これで読める</button><span class="citry"></span></div></div>`);
  const $s = s => el.querySelector(s);
  function draw() {
    const dial = (n, v) => `<div class="cid"><span>円盤${n}</span><button class="btn sm" data-d="${n}|-1">◀</button><b>${v}</b><button class="btn sm" data-d="${n}|1">▶</button><small>A→${String.fromCharCode(65 + (26 - v) % 26)}</small></div>`;
    $s('.cidial').innerHTML = dial('Ⅰ', s1) + (dbl ? dial('Ⅱ', s2) : '');
    $s('.cipt b').textContent = enc(ct, (26 - s1) % 26, (26 - (dbl ? s2 : s1)) % 26);
    $s('.citry').textContent = `やり直せる回数：${tries}`;
    el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const [n, d] = b.dataset.d.split('|'); if (n === 'Ⅰ') s1 = (s1 + +d + 26) % 26; else s2 = (s2 + +d + 26) % 26; draw(); });
  }
  const kd = e => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); const d = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1; if (dbl && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) s2 = (s2 + d + 26) % 26; else s1 = (s1 + d + 26) % 26; draw(); } };
  addEventListener('keydown', kd, true); MG.cleanup = () => removeEventListener('keydown', kd, true);
  $s('.cigo').onclick = () => {
    if (done) return; const out = $s('.cipt b').textContent;
    if (out === plain) { done = true; return mgEnd(cb, { ok: true, q: clamp(.6 + tries * .13, .6, 1), jp: C.jp, place: C.place }, '解けた！', `「${C.la}」\n――${C.jp}。`); }
    tries--; if (tries <= 0) { done = true; return mgEnd(cb, { ok: false }, '解けなかった', '頭が痛くなってきた。日を改めよう。'); }
    toast('まだ意味の通る文にならない。');  draw();
  };
  draw();
}

// ================= ローマ数字の計算勝負 =================
function mgCalc(o, cb) {
  const p = G.p, N = 7; let k = 0, me = 0, him = 0, t = 0, lim = 0, done = false, cur = null, wait = false;
  const el = mgOpen(`計算勝負 ― ${o.merchant}`, '商人の算盤より早く、ローマ数字の答えを選べ（先に4勝）', `<div class="m2 m2calc"><div class="caq"></div><div class="caab"><span>商人の算盤</span><div class="cabar"></div></div><div class="caopt"></div><div class="casc"></div></div>`);
  const $s = s => el.querySelector(s);
  function gen() {
    const ty = k < 2 ? '+' : k < 4 ? pick(['+', '−']) : pick(['−', '×', '×']);
    let a, b, ans;
    if (ty === '+') { a = 12 + Math.floor(Math.random() * 80); b = 9 + Math.floor(Math.random() * 60); ans = a + b; }
    else if (ty === '−') { a = 40 + Math.floor(Math.random() * 120); b = 8 + Math.floor(Math.random() * (a - 10)); ans = a - b; }
    else { a = 3 + Math.floor(Math.random() * 10); b = 4 + Math.floor(Math.random() * 12); ans = a * b; }
    const opts = new Set([ans]); for (const d of shuf([1, -1, 10, -10, 5, -5, 9, -9])) { if (opts.size >= 4) break; if (ans + d > 0) opts.add(ans + d); }
    cur = { q: `${ROMAN(a)} ${ty} ${ROMAN(b)}`, ar: `${a} ${ty} ${b}`, ans, opts: shuf([...opts]) };
    lim = Math.max(4.5, 10 - k * .6 - (o.i || 0) * .3) + p.stats.logic / 40; t = 0; wait = false;
    $s('.caq').innerHTML = `<small>第${k + 1}問</small><b>${cur.q}</b><span>＝ ？</span>`;
    $s('.caopt').innerHTML = cur.opts.map(v => `<button class="btn" data-v="${v}">${ROMAN(v)}</button>`).join('');
    el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => answer(+b.dataset.v));
    score();
  }
  const score = msg => $s('.casc').innerHTML = `${msg ? msg + '<br>' : ''}あなた <b>${'●'.repeat(me)}</b>${'○'.repeat(4 - me)}　商人 <b>${'●'.repeat(him)}</b>${'○'.repeat(4 - him)}`;
  function answer(v) {
    if (done || wait) return; wait = true;
    if (v === cur.ans) { me++; score(`<b class="ok">正解！</b> ${cur.ar} ＝ ${cur.ans}`); } else { him++; score(`<b class="red">ちがう！</b> ${cur.ar} ＝ ${cur.ans}（${ROMAN(cur.ans)}）`); }
    next();
  }
  function next() { k++; if (me >= 4 || him >= 4 || k >= N) { done = true; const ok = me > him; return setTimeout(() => mgEnd(cb, { ok, q: clamp(.55 + (me - him) * .1, .6, 1) }, ok ? '勝った！' : '負けた……', ok ? `${o.merchant}「……参った。約束どおり、写本はあなたのものだ」` : `${o.merchant}「算盤には勝てませんな、学者どの」\n賭け金を取られた。`), 700); } setTimeout(gen, 900); }
  let raf, last = performance.now();
  MG.cleanup = () => cancelAnimationFrame(raf);
  function loop(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; if (!wait && !done && cur) { t += dt; if (t >= lim) { wait = true; him++; score(`商人が先に答えた。「${ROMAN(cur.ans)}」`); next(); } } $s('.cabar').innerHTML = m2bar(t, lim || 1, 'red'); if (!done) raf = requestAnimationFrame(loop); }
  gen(); raf = requestAnimationFrame(loop);
}

// ================= 任意討論会 =================
const QD = { A: ['権威', '教父と哲学者の言葉を引く', 'auth'], L: ['論理', '三段論法で詰める', 'logic'], E: ['経験', '見たこと・試したことを示す', 'obs'], D: ['区別', '「ある意味では」と概念を分ける', 'rhet'] };
const QD_BEAT = { A: 'E', E: 'L', L: 'D', D: 'A' };
const QD_TELL = { A: ['相手は分厚い書物を開いた……', '相手は「アウグスティヌス曰く」と口を開きかけた……'], L: ['相手は指を折って前提を数えている……', '相手は「ゆえに」と小さくつぶやいた……'], E: ['相手は懐から石と磁石を取り出した……', '相手は「わが目で見たのだ」と言いたげだ……'], D: ['相手は「しかし、ある意味では」と前置きしかけた……', '相手は言葉の意味を確かめるように首をかしげた……'] };
function mgQuodl(o, cb) {
  const p = G.p, ost = 38 + o.i * 6; let aud = 0, round = 0, done = false, hand = [], intent = null;
  const deal = () => { hand = shuf(['A', 'L', 'E', 'D', ...shuf(['A', 'L', 'E', 'D']).slice(0, 1)]).slice(0, 4); };
  const el = mgOpen(`任意討論会 ― ${o.opp}`, '何についてでも論じる大討論。聴衆を引き寄せよ（6回）', `<div class="m2 m2qd"><div class="qdaud"></div><div class="qdtell parch"></div><div class="qdhand"></div><div class="qdrule"><small>権威は経験に勝ち、経験は論理に勝ち、論理は区別に勝ち、区別は権威に勝つ。（権威と論理、経験と区別は互角＝能力の勝負）</small></div><div class="qdlog"></div></div>`);
  const $s = s => el.querySelector(s);
  function draw(msg) {
    intent = pick(Object.keys(QD)); const tell = chance(.72) ? intent : pick(Object.keys(QD));
    $s('.qdaud').innerHTML = `<span>${o.opp}側</span><div class="qdbar"><i style="left:${50 + aud * 5}%"></i></div><span>あなた側</span><small>第${round + 1}/6問</small>`;
    $s('.qdtell').innerHTML = (msg ? `<div class="ctpre">${msg}</div>` : '') + pick(QD_TELL[tell]);
    $s('.qdhand').innerHTML = hand.map((c, j) => `<button class="qdc c${c}" data-j="${j}"><b>${QD[c][0]}</b><span>${QD[c][1]}</span><i>${STAT_JP[QD[c][2]]} ${Math.round(p.stats[QD[c][2]])}</i></button>`).join('');
    el.querySelectorAll('[data-j]').forEach(b => b.onclick = () => play(hand[+b.dataset.j]));
  }
  function play(c) {
    if (done) return; round++; const o2 = intent; let d, r;
    if (QD_BEAT[c] === o2) { d = 3 + p.stats[QD[c][2]] / 50; r = `<b class="ok">${QD[c][0]}で${QD[o2][0]}を打ち破った！</b>`; }
    else if (QD_BEAT[o2] === c) { d = -3; r = `<b class="red">相手の${QD[o2][0]}に、${QD[c][0]}では歯が立たない。</b>`; }
    else if (c === o2) { d = (p.stats[QD[c][2]] - ost) / 20; r = `互いに${QD[c][0]}をぶつけ合った。`; }
    else { d = (p.stats[QD[c][2]] - ost) / 15; r = `${QD[c][0]}と${QD[o2][0]}の押し合い。`; }
    aud = clamp(aud + d, -10, 10);
    $s('.qdlog').insertAdjacentHTML('afterbegin', `<div>${round}. あなた：${QD[c][0]}／相手：${QD[o2][0]} → ${d >= 0 ? '+' : ''}${d.toFixed(1)}</div>`);
    if (aud >= 10 || aud <= -10 || round >= 6) { done = true; const ok = aud >= 2; return mgEnd(cb, { ok, q: clamp(.55 + aud / 20, .55, 1) }, ok ? '聴衆はあなたに喝采した！' : '論戦に敗れた', ok ? '「見事な決定（デテルミナティオ）だ！」' : `聴衆は${o.opp}を讃えている。`); }
    deal(); draw(r);
  }
  deal(); draw('鐘が鳴り、大講堂に人があふれた。');
}

// ================= 写字生集め =================
const SCRIBE_N = ['老ウルリヒ', '若いペトルス', 'ゲルトルート修道女', 'ヤーコプ', 'マルティン', 'フーゴ', '片目のランベルト', 'アグネス修道女'];
function mgScribe(o, cb) {
  const p = G.p, R = Math.random;
  const cs = shuf(SCRIBE_N).slice(0, 5).map(n => { const sk = 1 + Math.floor(R() * 5); return { n, sk, sp: Math.round(22 - sk * 3 + R() * 5), wg: Math.max(1, Math.round(sk * .9 + R() * 1.2)), on: false }; });
  const el = mgOpen('写字生を集める', `${o.pages}葉を${o.due}週以内に写す`, `<div class="m2 m2sc"><div class="sclist"></div><div class="scplan parch"></div><div class="scbtn"><button class="btn green scgo">この顔ぶれで頼む</button><button class="btn gray scx">やめる</button></div></div>`);
  const $s = s => el.querySelector(s);
  const plan = () => { const on = cs.filter(c => c.on), sp = on.reduce((a, c) => a + c.sp, 0), wg = on.reduce((a, c) => a + c.wg, 0), wk = sp ? Math.ceil(o.pages / sp) : 99, cost = wk * wg, q = sp ? on.reduce((a, c) => a + c.sk * c.sp, 0) / sp / 5 : 0; return { on, sp, wg, wk, cost, q }; };
  function draw() {
    $s('.sclist').innerHTML = cs.map((c, j) => `<button class="scc ${c.on ? 'on' : ''}" data-j="${j}"><b>${c.n}</b><div>腕前 ${'★'.repeat(c.sk)}${'☆'.repeat(5 - c.sk)}</div><div>速さ 週${c.sp}葉</div><div>給金 週${c.wg}F</div></button>`).join('');
    const P = plan(), okT = P.wk <= o.due, okM = P.cost <= p.money;
    $s('.scplan').innerHTML = P.on.length ? `仕上がり：<b class="${okT ? '' : 'red'}">${P.wk}週</b>（期限${o.due}週）　費用：<b class="${okM ? '' : 'red'}">${P.cost}F</b>（所持金${Math.round(p.money)}F）　写しの出来：<b>${Math.round(P.q * 100)}</b><br><small>腕のいい写字生ほど遅くて高い。人数を増やせば早いが、出来は平均になる。</small>` : '写字生を選んでください。';
    $s('.scgo').disabled = !(P.on.length && okT && okM);
    el.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { cs[+b.dataset.j].on = !cs[+b.dataset.j].on; draw(); });
  }
  $s('.scgo').onclick = () => { const P = plan(); mgClose(); cb({ ok: true, weeks: P.wk, cost: P.cost, q: clamp(.35 + P.q * .65, .5, 1), names: P.on.map(c => c.n) }); };
  $s('.scx').onclick = () => { mgClose(); cb({ cancel: true }); };
  draw();
}
