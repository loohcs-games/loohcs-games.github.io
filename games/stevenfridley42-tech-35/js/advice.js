'use strict';
// ===== 宰相ヘミウヌの助言（チュートリアルのあと、困ったときにその場で） =====
// 時は止めない。同じ助言は、しばらく（cool日）たつまで出さない。
const cons = () => G.pop + G.conscripts;
const ADVICE = [
  { id: 'bread', t: 'パンが足りない', cool: 90, el: '#tabs [data-m="food"]',
    when: () => G.food && G.food.food < 0.95 && G.res.bread < cons() * 2,
    b: () => `パンが足りず、腹をすかせている者がいる。<b>「食べ物」→「パン焼き場」</b>を増やすか、<b>「⚒ 仕事の割り振り」</b>で「食べ物」を上にしよう。漁師の小屋の<b>干し魚</b>もパンの代わりになる。` },
  { id: 'beer', t: 'ビールが足りない', cool: 90, el: '#tabs [data-m="food"]',
    when: () => G.food && G.food.beer < 0.95 && G.res.beer < cons() * 2,
    b: () => 'ビールが切れかけている。労働者にとってビールは給料そのもの。足りない日が続くと<b>座りこみ</b>が起きるぞ。<b>「ビール醸造所」</b>を増やそう。' },
  { id: 'grainLow', t: '穀物が少ない', cool: 120, el: '#r_grain',
    when: () => G.res.grain < cons() * 0.25 * Math.max(10, 240 - doyOf()) / 10 && doyOf() < 230,
    b: () => `倉の穀物が、刈り入れまでもちそうにない。パンとビールは穀物から作る。<b>港の注文</b>をひかえる、<b>畑</b>を増やす、<b>漁師の小屋</b>で魚をとる、などで乗りきろう。` },
  { id: 'grainFull', t: '倉があふれる', cool: 150, el: '#tabs [data-m="food"]',
    when: () => G.res.grain >= storeCap() * 0.97,
    b: () => `倉がいっぱいだ（${fmt(storeCap())}袋まで）。入りきらない穀物は腐ってしまう。<b>「食べ物」→「穀物倉」</b>を建てよう。` },
  { id: 'house', t: '家が足りない', cool: 150, el: '#tabs [data-m="live"]',
    when: () => G.pop >= housing() - 2 && G.morale > 45,
    b: () => '村に空き家がない。人は<b>住む家</b>があれば自然と集まってくる。<b>「住まい」→「日干しレンガの家並み」</b>を建てて、人手を増やそう。' },
  { id: 'camp', t: '宿舎が足りない', cool: 300, el: '#tabs [data-m="live"]',
    when: () => G.levyShort > 0,
    b: () => { const n = G.levyShort; G.levyShort = 0; return `宿舎が足りず、賦役の労働者${fmt(n)}人を帰してしまった。<b>宿舎1つで150人</b>泊まれる。次の増水期までに<b>「労働者の宿舎」</b>を建てておこう。`; } },
  { id: 'tools', t: 'たがねが足りない', cool: 120, el: '#tabs [data-m="craft"]',
    when: () => G.res.tools < 10 && nBuilt('quarry') > 0,
    b: () => '銅のたがねが尽きかけている。たがねがないと、石切りは3分の1の速さになる。<b>「材料」→「銅の工房」</b>で作るか、<b>港</b>で銅を取り寄せよう。' },
  { id: 'copper', t: '銅が足りない', cool: 150, el: '[data-p="harbor"]',
    when: () => G.res.copper < 8 && nBuilt('coppersmith') > 0,
    b: () => '銅の工房に銅がない。<b>「⛵ 港の注文」</b>でシナイの銅を取り寄せよう。「自動」にしておけば、少なくなったら勝手に注文する。' },
  { id: 'sledge', t: 'ソリが足りない', cool: 150, el: '#tabs [data-m="craft"]',
    when: () => G.pyr.phase === 'build' && Math.floor(G.res.sledges) * 20 < G.pyr.assigned.haul * 0.7,
    b: () => `運搬組が${fmt(G.pyr.assigned.haul)}人いるのに、ソリは${Math.floor(G.res.sledges)}台（${Math.floor(G.res.sledges) * 20}人分）しかない。あぶれた者は石を運べない。<b>「材料」→「木工所」</b>でソリを作ろう（杉材が要る）。` },
  { id: 'bricks', t: 'レンガが足りない', cool: 120, el: '#tabs [data-m="craft"]',
    when: () => G.pyr.phase === 'build' && G.res.bricks < 40,
    b: () => '日干しレンガが尽きた。傾斜路がのびないと、上の段に石を積めない。<b>「材料」→「レンガ場」</b>を増やそう。' },
  { id: 'ramp', t: '傾斜路が追いつかない', cool: 150, el: '[data-p="pyramid"]',
    when: () => G.pyr.phase === 'build' && G.pyr.ramp < G.pyr.layer && G.pyr.layer > 0,
    b: () => '傾斜路が、いま積んでいる段まで届いていない。石が運べても据えられない。<b>「△ ピラミッド現場」</b>で<b>傾斜路組</b>を増やし、レンガを切らさないように。' },
  { id: 'casing', t: '化粧石', cool: 200, el: '[data-p="harbor"]',
    when: () => G.pyr.phase === 'build' && G.res.casing + G.site.casing < 50 && G.orders.every(o => o.k !== 'casing') && G.stats.blocks > 200,
    b: () => 'ピラミッドの外側は、白い<b>トゥーラの化粧石</b>で覆う。これは村では切れない。<b>「⛵ 港の注文」</b>で取り寄せよう。' },
  { id: 'granite', t: '王の間の花崗岩', cool: 300, el: '[data-p="harbor"]',
    when: () => G.pyr.phase === 'build' && G.pyr.layer >= 10 && G.pyr.layer <= 14 && G.res.granite + G.site.granite < 20,
    b: () => 'もうすぐ<b>王の間</b>の段だ。王の間は、はるか南の<b>アスワンの赤い花崗岩</b>で組む。船旅は長いので、早めに港で注文しておけ。' },
  { id: 'health', t: '病人が多い', cool: 120, el: '#tabs [data-m="care"]',
    when: () => G.health < 50,
    b: () => '健康がかなり悪い。食べ物が足りているか確かめ、<b>「暮らし」→「医者の家」</b>を建てよう。家が狭すぎても病は広がる。' },
  { id: 'morale', t: '士気が低い', cool: 120, el: '[data-p="overview"]',
    when: () => G.morale < 40,
    b: () => '人々の士気が落ちている。<b>「📜 村のようす」</b>で、何が士気を下げているかが分かる。ビール・祠・ヤシの木陰・休みの日が助けになる。' },
  { id: 'idle', t: '手のあいた者がいる', cool: 200, el: '[data-p="jobs"]',
    when: () => G.idle > 60 && G.day > 30,
    b: () => `${fmt(G.idle)}人が仕事がなく、ぶらぶらしている。<b>建物を増やす</b>か、<b>「△ ピラミッド現場」</b>で組の人数の上限を上げよう。` },
  { id: 'trust', t: '王の信頼', cool: 200, el: '#mor',
    when: () => G.trust < 35,
    b: () => `王の信頼が${Math.round(G.trust)}まで落ちている。<b>王の命令</b>を果たす、<b>段を積み上げる</b>、王を迎えるときにもてなす、などで取りもどそう。8を下回ったまま90日たつと、長を解かれる。` },
  { id: 'akhet', t: 'アケト（増水期）', cool: 340, once: false, el: '#season',
    when: () => doyOf() >= 8 && doyOf() < 20 && G.day > 20,
    b: () => '増水期だ。畑は水の下で、農民の手があく。国中から<b>賦役の労働者</b>も来ている。いまこそ<b>ピラミッドの季節</b>だ。現場の組の人数を増やそう。' },
  { id: 'peret', t: 'ペレト（種まき期）', cool: 340, el: '[data-p="jobs"]',
    when: () => doyOf() >= 96 && doyOf() < 110,
    b: () => '水が引いた。黒い泥の残る畑から種をまく。賦役の労働者は自分の村へ帰っていく。<b>「⚒ 仕事の割り振り」</b>で「食べ物」を上にしておこう。' },
  { id: 'shemu', t: 'シェムウ（収穫期）', cool: 340, el: '#r_grain',
    when: () => doyOf() >= 241 && doyOf() < 255,
    b: () => '麦が実った。刈り入れた穀物が、次の1年分のパンとビールになる。<b>倉があふれないか</b>気をつけておけ。' },
  { id: 'vill', t: '村人が話したがっている', cool: 9999, el: '[data-p="vill"]',
    when: () => villReadyCount() > 0,
    b: () => '<b>「👥 村人たち」</b>に赤い数字がついている。話したがっている村人がいるしるしだ。頼みごとを叶えると物語が進み、最後には村の力になる。' },
  { id: 'task', t: '王の命令', cool: 9999, el: '[data-p="overview"]',
    when: () => G.ev && G.ev.task,
    b: () => `王の命令「${G.ev.task.name}」は、<b>「📜 村のようす」</b>で残りの日数を確かめられる。果たせば信頼と褒美、果たせなければ信頼が大きく下がる。` },
];
function advInit() { if (!G.adv) G.adv = { on: true, seen: {} }; }
let advCur = null;
function advCheck() {
  if (!G || G.tutOn) return; advInit();
  if (!G.adv.on || UI.ev || $('#movie').style.display === 'block') return;
  if (advCur) { advHighlight(); return; }
  if (G.day - (G.adv.lastDay || -99) < 8) return;   // 続けて出しすぎない
  for (const a of ADVICE) {
    const last = G.adv.seen[a.id];
    if (last !== undefined && G.day - last < a.cool) continue;
    if (!a.when()) continue;
    G.adv.seen[a.id] = G.day; G.adv.lastDay = G.day; advShow(a); return;
  }
}
function advShow(a) {
  advCur = a;
  const el = $('#advisor'); el.style.display = 'block'; el.classList.add('adv');
  el.innerHTML = `<div class="who">宰相ヘミウヌの助言</div><h4>${a.t}</h4><p>${a.b()}</p>
    <div class="cbtn"><button data-adv="ok">わかった</button><button class="skip" data-adv="off">助言を出さない</button></div>`;
  advHighlight();
}
function advHighlight() {
  document.querySelectorAll('.coach-hl').forEach(e => e.classList.remove('coach-hl'));
  const arrow = $('#coachArrow'), t = advCur && advCur.el ? document.querySelector(advCur.el) : null;
  if (t && t.getClientRects().length) {
    t.classList.add('coach-hl'); const r = t.getBoundingClientRect(), up = r.top < window.innerHeight / 2;
    arrow.style.display = 'block'; arrow.textContent = up ? '▲' : '▼'; arrow.className = up ? 'up' : 'down';
    arrow.style.left = (r.left + r.width / 2 - 14) + 'px'; arrow.style.top = (up ? r.bottom + 4 : r.top - 40) + 'px';
  } else arrow.style.display = 'none';
}
function advClose(off) {
  advCur = null; const el = $('#advisor'); el.style.display = 'none'; el.classList.remove('adv'); clearCoach();
  if (off) { G.adv.on = false; log('ヘミウヌの助言を止めた（メニューからまた出せる）。'); }
}
