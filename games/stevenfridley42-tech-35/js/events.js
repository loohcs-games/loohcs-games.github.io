'use strict';
// ===== できごと（第2段階） =====
// 大きいできごと＝動く一枚絵＋選択肢、小さいできごと＝お知らせだけ。
// 選んだ答えによって、数か月後に「続き」が起きることがある。王の信頼が低すぎると、長を解かれる。

function evInit() {
  if (!G.ev) G.ev = { next: 75, last: {}, queue: [], mods: [], task: null, flags: {}, short: 0, low: 0, yLayer: 0, n: 0 };
  if (G.trust === undefined) G.trust = 60;
}
const evRnd = (a, b) => a + Math.random() * (b - a);
const evPick = (a) => a[Math.floor(Math.random() * a.length)];
const consumersNow = () => G.pop + G.conscripts;
const nBld = (t) => G.bld.filter(b => b.t === t && b.built >= 1).length;
function addMod(o) { G.ev.mods.push(Object.assign({ until: G.day + (o.days || 30) }, o)); }
function evMul(k) { let m = 1; if (G.ev) for (const o of G.ev.mods) if (o[k] !== undefined) m *= o[k]; return m; }
function evSum(k) { let s = 0; if (G.ev) for (const o of G.ev.mods) if (o[k]) s += o[k]; return s; }
function trustMul() { return 0.4 + (G.trust === undefined ? 60 : G.trust) * 0.01; }
function addTrust(n) { G.trust = clamp(G.trust + n, 0, 100); }
function take(k, n) { const t = Math.min(G.res[k], n); G.res[k] -= t; return t; }
function can(need) { for (const k in need) if ((G.res[k] || 0) < need[k]) return false; return true; }
function killN(n) {
  for (let i = 0; i < n; i++) {
    if (G.conscripts > 0 && Math.random() < G.conscripts / consumersNow()) G.conscripts--; else { G.pop--; G.popF--; }
  }
  G.stats.deaths += n; G.deathPen = Math.min(14, G.deathPen + 3 * n);
}
function queueEv(id, inDays, d) { G.ev.queue.push({ id, day: G.day + Math.round(inDays), d: d || {} }); }
const trustWord = (t) => t >= 80 ? '厚い' : t >= 60 ? 'ふつう' : t >= 35 ? '心配' : t >= 15 ? '低い' : '危ない';

// ---------- できごとの一覧 ----------
const EVENTS = {
  // ===== 病気 =====
  cough: {
    big: true, bad: true, scene: 'sick', title: '咳と熱',
    w: () => consumersNow() > 250 ? 0.8 + (G.health < 60 ? 0.8 : 0) + (G.conscripts > campCap() ? 0.6 : 0) : 0,
    text: () => `石切り場の男たちに、咳と熱が広がりはじめた。まだ${Math.round(8 + Math.random() * 12)}人ほどだが、宿舎は人でぎゅうぎゅうだ。${nBld('physician') ? '医者の家の者が、どうするかと聞きに来た。' : '村にはまだ医者がいない。'}`,
    choices: () => [
      { label: '医者に診せ、病人を集めて休ませる', note: `穀物−300・20日のあいだ現場の力−10%`, need: { grain: 300 },
        act: () => { take('grain', 300); addMod({ name: '病人の看病', pyr: 0.9, quarry: 0.9, health: nBld('physician') ? -2 : -5, days: 20 });
          return nBld('physician') ? '医者は苦い薬草を煎じ、熱い額に湿った布をあてた。10日もすると、ほとんどの者が起き上がった。' : '医者がいないので、村の年寄りが薬草を煎じた。治りは遅いが、病は広がらずにすんだ。'; } },
      { label: '家や宿舎に帰して、しっかり休ませる', note: '15日のあいだ働き手が少し減る・士気が少し上がる',
        act: () => { addMod({ name: '病人を休ませる', pyr: 0.8, quarry: 0.8, morale: 3, health: -2, days: 15 }); return '「長は自分たちを使い捨てにしない」。休んだ者たちは、元気になると前より力を入れて石を引いた。'; } },
      { label: '気づかないふりをして、働かせつづける', note: '何も失わない（今は）',
        act: () => { queueEv('plague', evRnd(20, 40)); return '男たちは咳をしながら、今日もソリを引いた。……誰も何も言わなかった。'; } },
    ],
  },
  plague: {
    big: true, bad: true, scene: 'plague', title: 'はやり病', chainOnly: true,
    text: () => '隠していた病が、村じゅうに広がってしまった。毎日のように誰かが倒れ、女たちの泣き声が聞こえる。',
    choices: () => [
      { label: '病人の家を、村の外れに分ける', note: '40日のあいだ現場の力−40%・死者は少なめ',
        act: () => { addMod({ name: 'はやり病（隔離）', sick: nBld('physician') ? 0.6 : 1.0, health: -14, pyr: 0.6, quarry: 0.7, morale: -4, days: 40 }); return '病人の家には赤い印がつけられ、食べ物は戸口に置かれた。つらいが、病の広がりはゆっくりになった。'; } },
      { label: '神官に祈らせ、香をたく', note: `穀物−200${nBld('shrine') ? '' : '・祠がないので効き目は薄い'}`, need: { grain: 200 },
        act: () => { take('grain', 200); addMod({ name: 'はやり病（祈り）', sick: nBld('shrine') ? 1.4 : 2.2, health: -18, morale: 5, days: 45 }); return '乳香の煙が村をつつみ、神官は病の悪霊を追いはらう呪文をとなえた。人々の心は少し落ち着いた。'; } },
      { label: '工事を止め、全員を休ませる', note: '20日のあいだ工事が止まる・王の信頼−6',
        act: () => { addMod({ name: 'はやり病（全員休み）', sick: 0.5, health: -6, pyr: 0, quarry: 0, days: 20 }); addTrust(-6); return '石の音が止まった台地は、しんと静かだった。病は早くおさまったが、メンフィスから「工事はどうした」と使いが来た。'; } },
    ],
  },
  // ===== 事故 =====
  ramp: {
    big: true, bad: true, scene: 'accident', title: '傾斜路が崩れた',
    w: () => G.pyr.phase === 'build' && G.pyr.ramp >= 3 ? 1.1 : 0,
    pre: () => { killN(3); G.pyr.rampWork = 0; },
    text: () => '石を積んだソリが坂を上っていたとき、傾斜路の土台が崩れた。3人が石の下敷きになって亡くなった。坂は途中で切れてしまっている。',
    choices: () => [
      { label: 'レンガで土台から固め直す', note: 'レンガ−300', need: { bricks: 300 },
        act: () => { take('bricks', 300); return '土台に日干しレンガを何重にも積み、木の梁を通した。前より丈夫な坂になった。'; } },
      { label: '石くずで埋めて、すぐ工事を再開する', note: '何も使わない',
        act: () => { if (!G.ev.flags.ramp2) queueEv('ramp2', evRnd(35, 70)); return '崩れた所に石くずを放りこみ、上から踏み固めた。その日の夕方には、もうソリが上っていた。'; } },
      { label: '工事を止め、亡くなった者を手厚く葬る', note: '5日工事が止まる・穀物−400・士気が上がる', need: { grain: 400 },
        act: () => { take('grain', 400); addMod({ name: '葬儀', pyr: 0, days: 5 }); addMod({ name: '仲間を大切にする長', morale: 8, days: 45 }); G.deathPen = Math.max(0, G.deathPen - 4);
          return '3人は台地の労働者の墓に、パンとビールの壺といっしょに葬られた。仲間たちは長に深く頭を下げた。'; } },
    ],
  },
  ramp2: {
    big: true, bad: true, scene: 'accident', title: 'また崩れた', chainOnly: true,
    pre: () => { G.ev.flags.ramp2 = true; killN(6); if (G.pyr.ramp > G.pyr.layer) G.pyr.ramp--; G.pyr.rampWork = 0; addTrust(-5); },
    text: () => '石くずで埋めただけの所から、傾斜路がまた崩れた。今度は6人が亡くなり、坂は1段ぶん低くなった。うわさはメンフィスにも届いた。',
    choices: () => [
      { label: '今度こそ、レンガでしっかり直す', note: 'レンガ−500', need: { bricks: 500 },
        act: () => { take('bricks', 500); return '二度と崩れないよう、熟練のレンガ職人が坂を一から組み直した。'; } },
      { label: '手を抜いた監督をむち打ちにする', note: '30日士気−10・王の信頼+3',
        act: () => { addMod({ name: '監督の処罰', morale: -10, days: 30 }); addTrust(3); return '監督は人々の前でむち打たれた。王の役人は満足したが、村には重い空気が残った。'; } },
    ],
  },
  rockfall: {
    small: true, bad: true, w: () => nBld('quarry') ? 0.7 : 0,
    act: () => { const n = Math.random() < 0.4 ? 2 : 1; killN(n); return { text: `石切り場で岩が崩れ、${n}人が亡くなった。`, kind: 'bad' }; },
  },
  // ===== ストライキ =====
  strike: {
    big: true, bad: true, scene: 'strike', title: '「腹がへった！」',
    w: () => 0,   // 食べ物が足りない日が続くと起きる（evDay）
    text: () => '「わたしたちは腹がへっている！」 パンとビールの配給が足りない日が続き、現場の労働者たちが道具を置いて、ピラミッドの前に座りこんだ。',
    choices: () => {
      const c = consumersNow(), g = Math.round(c * 0.15);
      return [
        { label: '倉を開いて、パンとビールを配る', note: `穀物−${fmt(g)}（パンとビールに）・士気が上がる`, need: { grain: g },
          act: () => { take('grain', g); G.res.bread += g * 10; G.res.beer += g * 10; G.ev.short = 0; addMod({ name: '倉を開いた', morale: 10, days: 30 }); return '大きなかごに焼きたてのパンが積まれ、ビールの壺が配られた。歌声とともに、ソリがまた動きだした。'; } },
        { label: '「次の月には必ず」と約束する', note: '10日のあいだ現場の力−20%',
          act: () => { addMod({ name: '座りこみ', pyr: 0.8, days: 10 }); queueEv('strikeCheck', 30); G.ev.short = 0; return '労働者たちは顔を見合わせ、しぶしぶ立ち上がった。「次の月だぞ。忘れるなよ」'; } },
        { label: '兵に命じて、むりやり働かせる', note: '40日士気−15・逃げる者が出る・王の信頼+2',
          act: () => { addMod({ name: 'むりやり働かせた', morale: -15, pyr: 0.75, days: 40 }); const gone = Math.round(G.conscripts * 0.15); G.conscripts -= gone; addTrust(2); G.ev.short = 0;
            return `棒を持った兵が労働者を追い立てた。その夜、賦役の労働者${gone}人が闇にまぎれて逃げた。`; } },
      ];
    },
  },
  strikeCheck: {
    small: true, chainOnly: true,
    act: () => {
      if (G.food && G.food.beer >= 0.95 && G.food.food >= 0.95) { addMod({ name: '約束を守った', morale: 6, days: 40 }); return { text: '長は約束を守った。パンとビールは足りている。労働者たちは長を信じるようになった。', kind: 'good' }; }
      queueEv('strike2', 0); return null;
    },
  },
  strike2: {
    big: true, bad: true, scene: 'strike', title: '約束が破られた', chainOnly: true,
    pre: () => addTrust(-8),
    text: () => '約束の月が来ても、パンとビールは足りなかった。怒った労働者たちは宰相の役所まで行進し、そのことは王の耳にも入った。',
    choices: () => {
      const g = Math.round(consumersNow() * 0.3);
      return [
        { label: '倉を全部開いてでも配る', note: `穀物−${fmt(g)}・王の信頼−2`, need: { grain: g },
          act: () => { take('grain', g); G.res.bread += g * 10; G.res.beer += g * 10; addTrust(-2); addMod({ name: '倉を開いた', morale: 8, days: 30 }); return '倉の穀物はすべてパンとビールになった。今年の残りが心配だが、人々は仕事にもどった。'; } },
        { label: '首謀者を捕らえて罰する', note: '60日士気−20・逃げる者が多い',
          act: () => { addMod({ name: '首謀者の処罰', morale: -20, pyr: 0.7, days: 60 }); const gone = Math.round(G.conscripts * 0.3); G.conscripts -= gone; return `首謀者たちは連れていかれた。村は静かになったが、賦役の労働者${gone}人が逃げ出した。`; } },
      ];
    },
  },
  // ===== 天災 =====
  sandstorm: {
    small: true, bad: true, w: () => 0.8,
    act: () => { addMod({ name: '砂嵐', pyr: 0.3, quarry: 0.5, days: 3 }); return { text: '西の砂漠から熱い砂嵐（ハムシン）が吹きつけた。3日のあいだ、現場では目も開けていられない。', kind: 'warn' }; },
  },
  locusts: {
    big: true, bad: true, scene: 'locusts', title: 'イナゴの大群',
    w: () => { const d = doyOf(); return d >= 125 && d < 235 && G.bld.some(b => b.t === 'field' && b.d.sow > 0.3) ? 1.0 : 0; },
    text: () => '南の空が黒くなった――イナゴの大群だ！ ザアッという羽音とともに、青い麦の上に降りようとしている。',
    choices: () => [
      { label: '畑のまわりで火をたき、煙で追いはらう', note: '木材−20・麦が少しやられる', need: { wood: 20 },
        act: () => { take('wood', 20); fieldLoss(0.12); return '畑のあちこちで湿った草が燃やされ、煙の壁ができた。イナゴの多くは川の向こうへ去っていった。'; } },
      { label: '村じゅうで布と網を振って追う', note: '4日工事が止まる・麦がそこそこやられる',
        act: () => { fieldLoss(0.22); addMod({ name: 'イナゴ追い', pyr: 0.2, quarry: 0.3, days: 4 }); return '子どもも年寄りも、布を振り、鍋をたたいて走りまわった。つかまえたイナゴは、その晩のおかずになった。'; } },
      { label: '神に祈り、通りすぎるのを待つ', note: '運しだい',
        act: () => { const l = evPick([0.05, 0.15, 0.35, 0.5]); fieldLoss(l); return l < 0.2 ? '祈りが通じたのか、群れは東の砂漠へそれていった。' : `群れは三日三晩、畑に居すわった。麦の${Math.round(l * 100)}%が食べられてしまった。`; } },
    ],
  },
  rats: {
    big: true, bad: true, scene: 'rats', title: 'ネズミ',
    w: () => G.res.grain > 4000 && !G.ev.flags.cats ? 0.7 : 0,
    text: () => '倉の穀物袋が、夜のうちにあちこちかじられている。暖かくなって、ネズミが増えたのだ。',
    choices: () => [
      { label: 'ネコを飼う', note: '穀物−100・この先ネズミに強くなる', need: { grain: 100 },
        act: () => { take('grain', 100); G.ev.flags.cats = true; addMod({ name: 'ネコがいる', morale: 2, days: 360 }); return '近くの村から子ネコを何匹ももらってきた。ネコはバステト女神の聖なる動物。倉の番をしながら、子どもたちのいい遊び相手にもなった。'; } },
      { label: '倉を泥で塗り直し、穴をふさぐ', note: 'レンガ−150・穀物が少し減る', need: { bricks: 150 },
        act: () => { take('bricks', 150); const l = Math.round(G.res.grain * 0.03); G.res.grain -= l; return `穴をふさぎ、壁を塗り直した。かじられた穀物${fmt(l)}袋は捨てるしかなかった。`; } },
      { label: 'ほうっておく', note: '穀物が少し減る',
        act: () => { const l = Math.round(G.res.grain * 0.05); G.res.grain -= l; queueEv('rats2', evRnd(40, 80)); return `穀物${fmt(l)}袋がだめになった。……まあ、このくらいなら。`; } },
    ],
  },
  rats2: {
    small: true, bad: true, chainOnly: true,
    act: () => { if (G.ev.flags.cats) return null; const l = Math.round(G.res.grain * 0.15); G.res.grain -= l; return { text: `ほうっておいたネズミが倉じゅうに増えた！ 穀物${fmt(l)}袋が食い荒らされた。`, kind: 'bad' }; },
  },
  // ===== 祭り =====
  festival: {
    big: true, scene: 'festival', title: 'ミン神の収穫祭', chainOnly: true,
    text: () => '刈り入れが終わりに近づき、豊かな実りの神ミンの祭りの日が来た。人々はそわそわと、長が何と言うかを待っている。',
    choices: () => {
      const c = consumersNow();
      return [
        { label: '盛大に祝う', note: `パン−${fmt(c)}・ビール−${fmt(c * 2)}・3日工事を休む・士気が大きく上がる`,
          act: () => { const f = Math.min(1, G.res.bread / c, G.res.beer / (c * 2)); take('bread', c); take('beer', c * 2); addMod({ name: '祭りの休み', pyr: 0, quarry: 0, days: 3 }); addMod({ name: '盛大な収穫祭', morale: Math.round(6 + 10 * f), days: 45 });
            return f > 0.8 ? '太鼓とシストルムが鳴り、娘たちが舞った。神の像をのせた舟が村をめぐり、人々は夜どおしビールを飲んだ。' : 'パンとビールが途中で足りなくなったが、それでも人々は歌い、踊った。'; } },
        { label: 'ささやかに祝う', note: `ビール−${fmt(c * 0.7)}・士気が少し上がる`,
          act: () => { take('beer', c * 0.7); addMod({ name: '収穫祭', morale: 6, days: 25 }); return '仕事のあと、広場で神官が祈りをささげ、みんなでビールで乾杯した。'; } },
        { label: '工事を優先して、祭りはなし', note: '30日士気−8・王の信頼+1',
          act: () => { addMod({ name: '祭りがなかった', morale: -8, days: 30 }); addTrust(1); return '台地には今日も石を引くかけ声がひびいた。村では、こっそり祭りの歌を口ずさむ者がいた。'; } },
      ];
    },
  },
  // ===== 王 =====
  order: {
    big: true, scene: 'order', title: '王の命令',
    w: () => !G.ev.task && G.day > 200 ? 1.1 : 0,
    pre: (d) => { Object.assign(d, makeTask()); },
    text: (d) => `メンフィスから王の使者が来た。「クフ陛下のおおせである。${d.say}」`,
    choices: (d) => [
      { label: '謹んでお引き受けします', note: `期限 ${d.days}日・果たせば王の信頼+10と褒美、果たせなければ信頼−12`,
        act: () => { G.ev.task = { kind: d.kind, target: d.target, due: G.day + d.days, name: d.name }; addTrust(1); return '使者はうなずき、命令を書いたパピルスを置いていった。'; } },
      { label: '期限をのばしていただくよう願う', note: `期限 ${d.days + 100}日・王の信頼−3`,
        act: () => { G.ev.task = { kind: d.kind, target: d.target, due: G.day + d.days + 100, name: d.name }; addTrust(-3); return '使者は眉をひそめた。「陛下にお伝えはするが……あまり待たせるな」'; } },
    ],
  },
  tax: {
    big: true, scene: 'order', title: '神殿への納め',
    w: () => G.day > 300 && G.res.grain > 6000 ? 0.6 : 0,
    text: () => '王の使者が来た。「メンフィスのプタハ神殿の大祭のため、穀物2000袋を差し出せ」',
    choices: () => [
      { label: '差し出す', note: '穀物−2000・王の信頼+5', need: { grain: 2000 }, act: () => { take('grain', 2000); addTrust(5); return '穀物を積んだ船が都へ下っていった。使者は満足そうだった。'; } },
      { label: '半分だけ差し出し、事情を話す', note: '穀物−1000・王の信頼−2', need: { grain: 1000 }, act: () => { take('grain', 1000); addTrust(-2); return '「工事の者たちを食べさせねばなりません」。使者は渋い顔で帰っていった。'; } },
      { label: '断る', note: '王の信頼−10', act: () => { addTrust(-10); return '使者は何も言わず船にもどった。その背中が、何よりこわかった。'; } },
    ],
  },
  visit: {
    big: true, scene: 'king', title: '王の視察',
    w: () => yearOf() >= 2 && G.pyr.phase !== 'survey' ? 0.6 : 0, cool: 500,
    text: () => '王クフが、輿に乗ってギザの現場を見に来られる！ 先ぶれの役人が、「明日の朝には着かれる」と告げていった。',
    choices: () => {
      const c = consumersNow();
      return [
        { label: 'ありのままを見せる', note: '村のようすしだい',
          act: () => { const ok = G.morale > 55 && G.health > 55; addTrust(ok ? 8 : -5); return ok ? '王は日焼けした労働者たちの顔を見て、満足そうにうなずかれた。「よく働いている」' : '王は、やせて咳をする労働者たちを黙って見ておられた。帰りぎわ、宰相に何かささやかれた。'; } },
        { label: '盛大にもてなす', note: `パン−${fmt(c)}・ビール−${fmt(c)}・穀物−500・王の信頼が上がる`, need: { grain: 500 },
          act: () => { take('bread', c); take('beer', c); take('grain', 500); addTrust(G.morale > 45 ? 10 : 6); addMod({ name: '王を迎えた', morale: 5, days: 30 }); return 'ヤシの葉で道が飾られ、楽師が笛を吹いた。王はたいそうお喜びになり、長に金の首飾りをくださった。'; } },
        { label: 'まずい所は隠して見せる', note: '王の信頼+5（今は）',
          act: () => { addTrust(5); if (G.morale < 50 || G.health < 50) queueEv('rumor', evRnd(30, 60)); return '病人は宿舎に閉じこめ、崩れた所には布をかけた。王は何も気づかずに帰っていかれた。'; } },
      ];
    },
  },
  rumor: {
    small: true, chainOnly: true,
    act: () => { addTrust(-12); return { text: '王の視察のとき隠していたことが、役人の耳に入った。王はたいそうお怒りだという。（王の信頼−12）', kind: 'bad' }; },
  },
  // ===== 交易 =====
  trade: {
    big: true, scene: 'trade', title: '船が来た',
    w: () => nBld('harbor') ? 0.9 : 0,
    pre: (d) => { d.kind = evPick(['byblos', 'punt', 'sinai']); },
    text: (d) => ({ byblos: '北の港町ビブロスから、レバノン杉の丸太を山ほど積んだ船が来た。船長は穀物と交換したいという。',
      punt: '南のはるかな国プントから来たという商人が、香料と黒檀、それに一匹のヒヒを連れて港に上がった。',
      sinai: 'シナイ半島の銅山から戻った遠征隊が、余った銅を売りたいと言ってきた。' })[d.kind],
    choices: (d) => ({
      byblos: [
        { label: '穀物600で、杉材80本', need: { grain: 600 }, note: '', act: () => { take('grain', 600); G.res.wood += 80; return '太くまっすぐな杉材が港に積み上げられた。いいソリがたくさん作れる。'; } },
        { label: '穀物300で、杉材35本', need: { grain: 300 }, note: '', act: () => { take('grain', 300); G.res.wood += 35; return '杉材を少し買った。船長は「また来る」と言って去った。'; } },
        { label: '断る', note: '', act: () => '船は南のメンフィスへと下っていった。' },
      ],
      punt: [
        { label: '穀物500で香料を買い、神々にささげる', need: { grain: 500 }, note: '90日士気+8', act: () => { take('grain', 500); addMod({ name: 'プントの香料', morale: 8, days: 90 }); return '乳香の甘い煙が祠からただよい、人々は「神々が喜んでおられる」と言い合った。'; } },
        { label: '穀物800でヒヒを買う', need: { grain: 800 }, note: '1年のあいだ士気+4', act: () => { take('grain', 800); G.ev.flags.baboon = true; addMod({ name: 'ヒヒがいる', morale: 4, days: 360 }); return 'ヒヒは知恵の神トートの使い。村の子どもたちは毎日ヒヒを見に集まった。'; } },
        { label: '断る', note: '', act: () => '商人は肩をすくめ、次の町へ向かった。' },
      ],
      sinai: [
        { label: '穀物500で、銅120デベン', need: { grain: 500 }, note: '', act: () => { take('grain', 500); G.res.copper += 120; return '緑がかった銅の塊が届いた。たがねがたくさん作れる。'; } },
        { label: '穀物250で、銅50デベン', need: { grain: 250 }, note: '', act: () => { take('grain', 250); G.res.copper += 50; return '銅を少し買った。'; } },
        { label: '断る', note: '', act: () => '遠征隊は都へ向かって去った。' },
      ],
    })[d.kind],
  },
  traveler: {
    small: true, w: () => G.pop < housing() ? 0.6 : 0,
    act: () => { const n = Math.round(evRnd(4, 10)); G.pop += n; G.popF += n; return { text: evPick([`旅の石工の一家${n}人が、うわさを聞いて村に住みついた。`, `上エジプトから、仕事を求めて${n}人がやってきた。`, `川の向こうの村から、嫁入りや婿入りで${n}人がやってきた。`]), kind: 'good' }; },
  },
  // ===== お告げ =====
  omen: {
    big: true, scene: 'omen', title: 'しるし',
    w: () => 0.6,
    pre: (d) => { d.good = Math.random() < 0.5; },
    text: (d) => d.good ? '夜、トキの群れが白く光りながら村の上を舞った。「知恵の神トート様のおしるしだ」と神官は言う。'
      : '夜明け前、王の旗竿の下でハヤブサが死んでいた。ホルス神の鳥だ。村人たちは不安げにささやき合っている。',
    choices: (d) => d.good ? [
      { label: '神官に祭りをさせる', note: 'ビール−200・40日士気+8', act: () => { take('beer', 200); addMod({ name: 'トキのしるし', morale: 8, days: 40 }); return '神官はトキの舞った場所で祈り、人々は「今年はいいことがある」と笑い合った。'; } },
      { label: '「神々も工事を見ておられる」と励ます', note: '30日現場の力+15%', act: () => { addMod({ name: 'トキのしるし', pyr: 1.15, quarry: 1.1, days: 30 }); return '労働者たちは、いつもより大きなかけ声でソリを引いた。'; } },
    ] : [
      { label: 'パンとビールを供え、神に許しを乞う', note: 'パン−300・ビール−300・次の悪いできごとを1つ防ぐ',
        act: () => { take('bread', 300); take('beer', 300); G.ev.flags.shield = true; addMod({ name: '供物', morale: 4, days: 20 }); return 'ハヤブサは亜麻布に包まれ、ていねいに葬られた。神官は「災いは遠ざかった」と言った。'; } },
      { label: '「ただの鳥だ」と気にしない', note: '30日士気−6',
        act: () => { addMod({ name: '不吉なしるし', morale: -6, days: 30 }); queueEv(evPick(['rockfall', 'sandstorm', 'cough', 'rats']), evRnd(20, 50), { omen: true }); return '長は笑ってみせたが、村人たちの顔は晴れなかった。'; } },
    ],
  },
  // ===== 長を解かれる =====
  dismiss: {
    big: true, scene: 'dismiss', title: '王の怒り', chainOnly: true,
    text: () => '宰相ヘミウヌが、きびしい顔でやって来た。「陛下は、おまえに失望しておられる。長の役目を解く、とのおおせだ」',
    choices: () => (G.ev.flags.second ? [] : [
      { label: 'ひざまずいて、もう一度だけ機会を乞う', note: '穀物が半分になる・一度だけ',
        act: () => { G.ev.flags.second = true; G.trust = 30; G.res.grain = Math.round(G.res.grain / 2); G.ev.low = 0; return 'ヘミウヌは長いあいだ黙っていたが、やがて言った。「……一度だけだ。倉の半分を罰として納めよ。次はない」'; } },
    ]).concat([
      { label: '役目を降りる（はじめから）', note: 'この村の物語はここで終わる',
        act: () => { G.ev.flags.over = true; return '長は村を去った。ギザの台地には、積みかけの石が静かに残された。……（メニューの「はじめから」で、新しい物語を始められます）'; } },
    ]),
  },
};
function fieldLoss(l) { for (const b of G.bld) if (b.t === 'field' && b.d.sow > 0 && b.d.harv < 1) b.d.loss = Math.min(0.9, (b.d.loss || 0) + l); }
function makeTask() {
  const p = G.pyr;
  if (p.phase === 'survey') return { kind: 'survey', target: 0, days: 150, name: '測量と整地を終える', say: '150日のうちに、測量と整地を終え、1段目の石を置け。' };
  if (p.phase === 'build' && Math.random() < 0.6) { const t = Math.min(PYR.layers, p.layer + 1); return { kind: 'layer', target: t, days: 220, name: `第${t}段まで積む`, say: `220日のうちに、第${t}段まで石を積み上げよ。` }; }
  const h = G.bld.filter(b => b.t === 'house').length + 3;
  return { kind: 'house', target: h, days: 140, name: `家並みを${h}つにする`, say: `工事の人手をふやすため、140日のうちに村の家並みを${h}つにせよ。` };
}
function taskDone(t) {
  if (t.kind === 'survey') return G.pyr.phase !== 'survey';
  if (t.kind === 'layer') return G.pyr.layer >= t.target || G.pyr.phase !== 'build';
  if (t.kind === 'house') return G.bld.filter(b => b.t === 'house' && b.built >= 1).length >= t.target;
  return false;
}

// ---------- 毎日の判定 ----------
function evDay() {
  evInit();
  const E = G.ev, doy = doyOf();
  E.mods = E.mods.filter(o => o.until > G.day);
  // はやり病の死者
  const sick = evSum('sick') * (perk('heal') ? 0.6 : 1);
  if (sick > 0) { E.sickAcc = (E.sickAcc || 0) + sick * consumersNow() / 1000; if (E.sickAcc >= 1) { const n = Math.floor(E.sickAcc); E.sickAcc -= n; killN(n); if (Math.random() < 0.25) log(`はやり病で${n}人が亡くなった。`, 'bad'); } }
  // 食べ物が足りない日が続くとストライキ
  if (G.food) { if (G.food.beer < 0.85 || G.food.food < 0.9) E.short++; else E.short = Math.max(0, E.short - 2); }
  // 王の命令
  if (E.task) {
    if (taskDone(E.task)) { addTrust(10); const r = Math.round(1500 * trustMul()); G.res.grain += r; log(`王の命令「${E.task.name}」を果たした！ 王の信頼が上がり、褒美の穀物${fmt(r)}袋が届いた。`, 'big'); E.task = null; }
    else if (G.day > E.task.due) { addTrust(-12); log(`王の命令「${E.task.name}」を期限までに果たせなかった。王の信頼が下がった。`, 'bad'); E.task = null; }
  }
  // 年ごとの評価
  if (doy === 0 && G.day > 0) {
    if (yearOf() >= 3 && G.pyr.phase === 'build' && G.pyr.layer <= E.yLayer) { addTrust(-6); log('この1年、ピラミッドは1段も高くならなかった。王はいらだっておられるという。', 'warn'); }
    E.yLayer = G.pyr.layer;
  }
  // 信頼が低すぎる
  if (G.trust < 8) { E.low++; if (E.low === 30) log('王の信頼がとても低い。このままでは長を解かれてしまう！', 'bad'); } else E.low = 0;
  if (E.flags.over) return;
  if (UI.ev) return;
  if (E.low >= 90) { E.low = 60; return fireEv('dismiss'); }
  if (G.tutOn) return;
  // 続き
  const qi = E.queue.findIndex(q => q.day <= G.day);
  if (qi >= 0) { const q = E.queue.splice(qi, 1)[0]; return fireEv(q.id, q.d); }
  if (E.short > 20 && (E.last.strike || -999) + 60 < G.day) return fireEv('strike');
  // 祭り
  if (doy === 255 && G.day > 40) return fireEv('festival');
  // ふつうのできごと（季節に1〜2つ）
  if (G.day >= E.next && G.day > 60) {
    E.next = G.day + Math.round(evRnd(55, 95));
    const pool = [];
    for (const id in EVENTS) {
      const d = EVENTS[id]; if (d.chainOnly || !d.w) continue;
      if ((E.last[id] || -999) + (d.cool || 240) > G.day) continue;
      const w = d.w(); if (w > 0) pool.push([id, w]);
    }
    let s = pool.reduce((a, p) => a + p[1], 0) * Math.random();
    for (const [id, w] of pool) { s -= w; if (s <= 0) return fireEv(id); }
  }
}
function fireEv(id, d = {}) {
  const def = EVENTS[id]; if (!def) return;
  if (def.bad && G.ev.flags.shield && !d.omen) { G.ev.flags.shield = false; G.ev.last[id] = G.day; log('悪いことが起きかけたが、ハヤブサに供えた供物のおかげか、何ごともなくすんだ。', 'good'); return; }
  G.ev.last[id] = G.day; G.ev.n++;
  if (def.small) { const r = def.act(d); if (r) log(r.text, r.kind === 'bad' || r.kind === 'warn' ? (r.kind) : 'good'), toast(r.text); return; }
  if (def.pre) def.pre(d);
  EVUI.show(id, d);
}

// ---------- 画面 ----------
const EVUI = {
  show(id, d) {
    const def = EVENTS[id], el = $('#event');
    UI.ev = { id, d, t: 0, wasPaused: UI.paused }; UI.paused = true; updateTop();
    const chs = def.choices(d);
    $('#evTitle').textContent = def.title; $('#evText').textContent = def.text(d); $('#evRes').style.display = 'none';
    $('#evCh').innerHTML = chs.map((c, i) => { const ok = !c.need || can(c.need); return `<button data-ec="${i}" ${ok ? '' : 'disabled'}>${c.label}${c.note || !ok ? `<small>${c.note || ''}${ok ? '' : '（足りない）'}</small>` : ''}</button>`; }).join('');
    $('#evCh').style.display = 'flex';
    el.style.display = 'flex'; UI.ev.chs = chs;
    $('#evCh').onclick = (e) => {
      const b = e.target.closest('[data-ec]'); if (!b || b.disabled) return;
      const r = UI.ev.chs[+b.dataset.ec].act();
      log(`${def.title}：${b.childNodes[0].textContent}`, 'info');
      $('#evCh').style.display = 'none';
      $('#evRes').style.display = 'block'; $('#evRes').innerHTML = `<p>${r}</p><button id="evOk">つづける ▶</button>`;
      $('#evOk').onclick = () => EVUI.close();
      updateTop();
    };
    const t0 = performance.now(), cv = $('#evPic'), loop = (now) => {
      if (!UI.ev || UI.ev.id !== id) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      UI.ev.t = (now - t0) / 1000;
      MOVIE.paint(cv.getContext('2d'), def.scene, UI.ev.t, cv.width / 1600, d);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  },
  close() {
    const was = UI.ev ? UI.ev.wasPaused : false;
    UI.ev = null; $('#event').style.display = 'none';
    if (G.ev.flags.over) { UI.paused = true; updateTop(); return; }
    UI.paused = was; updateTop();
  },
};
