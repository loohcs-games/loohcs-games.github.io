'use strict';
// ===== 村人の物語 =====
// 主な村人8人。「村人たち」の画面で話しかけ、頼みごとを叶えると次の章へ。最後まで進むと村が少し強くなる。
// 村人は年をとらない。誕生や死は物語の中でだけ起きる。

const nAll = (t) => G.bld.filter(b => b.t === t).length;
const nBuilt = (t) => G.bld.filter(b => b.t === t && b.built >= 1).length;
// 頼みごとの種類
//  bld:  建物をn個（できあがり）  give: 話しかけたときに渡す  layer: ピラミッドが第n段まで
//  phase: ピラミッドの段階       harvest: 刈り入れを見届ける     fest: 収穫祭をむかえる   days: 待つ
function reqText(r) {
  if (r.t === 'bld') return `${B[r.k].name}を${r.n}つにする`;
  if (r.t === 'give') return Object.keys(r.res).map(k => `${RES[k].name}${fmt(r.res[k])}${RES[k].unit || ''}`).join('・') + 'をわたす';
  if (r.t === 'layer') return `ピラミッドを第${r.n}段まで積む`;
  if (r.t === 'phase') return 'ピラミッドの石積みを始める';
  if (r.t === 'harvest') return '今年の刈り入れを見届ける';
  if (r.t === 'fest') return '次のミン神の収穫祭をむかえる';
  if (r.t === 'days') return `しばらく待つ（約${r.n}日）`;
  return '';
}
function reqProg(r, st) {
  if (r.t === 'bld') { const n = nBuilt(r.k); return { ok: n >= r.n, txt: `いま ${n} / ${r.n}` + (nAll(r.k) > n ? '（建設中あり）' : '') }; }
  if (r.t === 'give') return { ok: can(r.res), txt: can(r.res) ? '話しかけて渡せる' : '足りない', give: true };
  if (r.t === 'layer') { const l = G.pyr.phase === 'build' ? G.pyr.layer : G.pyr.phase === 'survey' ? 0 : PYR.layers; return { ok: l >= r.n, txt: `いま 第${l}段` }; }
  if (r.t === 'phase') return { ok: G.pyr.phase !== 'survey', txt: G.pyr.phase === 'survey' ? 'いまは測量・整地' : '' };
  if (r.t === 'harvest') { const ok = G.day > st.start && doyOf() >= 240 && G.bld.some(b => b.t === 'field' && b.d.harv > 0.5); return { ok, txt: ok ? '' : 'シェムウ（収穫期）に' }; }
  if (r.t === 'fest') { const ok = G.ev && (G.ev.last.festival || -1) > st.start; return { ok, txt: ok ? '' : '毎年シェムウのなかごろ' }; }
  if (r.t === 'days') { const left = st.start + r.n - G.day; return { ok: left <= 0, txt: left > 0 ? `あと${left}日` : '' }; }
  return { ok: false, txt: '' };
}

const VILL = [
  { id: 'ini', name: 'イニ', role: '石切り場の親方', place: 'quarry', look: { skin: '#6e4426', kilt: '#e8e0cc', bald: true, arm: 'staff', collar: ['#8a7a60'] },
    friend: { name: 'ケティ', look: { skin: '#8c5a36', kilt: '#efe6d0', s: 0.75 } },
    appear: () => nBuilt('quarry') >= 1, hint: '石切り場をひらくと会える',
    perk: { k: 'quarry', text: '石切りの速さ +12%' },
    ch: [
      { lines: [['イニ', '長どの、わしはイニ。三十年、石を切ってきた。王の墓の石を切れるとは、ありがたい話だ。'],
        ['イニ', 'だが、わしの手もそろそろ言うことを聞かん。弟子のケティに、知っていることを全部教えておきたい。'],
        ['ケティ', 'はじめまして！ ぼく、親方みたいな石工になりたいんです！'],
        ['イニ', '口だけは一人前でな。……長どの、ひとつ頼みがある。こいつに、自分のたがねを持たせてやりたい。']],
        req: { t: 'give', res: { tools: 20 } } },
      { lines: [['ケティ', 'たがねだ！ ぼくだけのたがね！'],
        ['イニ', '石には「目」がある。木の目と同じだ。目にそってくさびを打てば、岩は自分から割れてくれる。'],
        ['', 'ケティは毎日、日が沈むまで石と向き合った。手は豆だらけになったが、一度も弱音を吐かなかった。'],
        ['イニ', '長どの、石切り場をもうひとつ開いてくれんか。こいつに、自分の切り場を任せてみたい。']],
        req: { t: 'bld', k: 'quarry', n: 2 } },
      { lines: [['イニ', '見てくれ、ケティの切った石だ。角がぴしっと立っとる。'],
        ['ケティ', '親方、ぼく、ピラミッドのいちばん下になる石を切りたいです。'],
        ['イニ', 'ふん。なら、おまえの石が第1段に積まれるところを、その目で見てこい。']],
        req: { t: 'layer', n: 1 } },
      { lines: [['ケティ', '見ました！ ぼくの印を刻んだ石が、ちゃんと第1段にありました！'],
        ['イニ', '長どの。わしはもう、たがねを置こうと思う。'],
        ['イニ', '今日からは、ケティが親方だ。わしは日陰で、口だけ出させてもらうよ。'],
        ['ケティ', '親方……じゃなくて、イニじいさん。ずっと見ててくださいね。'],
        ['', 'ケティ親方の石切り場は、村でいちばん仕事が速いと評判になった。']] },
    ] },
  { id: 'merit', name: 'メリトイテス', role: 'パン焼き場の頭', place: 'village', look: { skin: '#9a6440', dress: '#f4eedc', longWig: true, arm: 'point', collar: ['#3f8a5a', '#e8c060'] },
    friend: { name: 'ネベト', look: { skin: '#a06a44', dress: '#f6f2e6', longWig: true, s: 0.9 } },
    appear: () => nBuilt('bakery') >= 2, hint: 'パン焼き場を2つにすると会える',
    perk: { k: 'food', text: 'パンとビールを作る速さ +10%' },
    ch: [
      { lines: [['メリトイテス', '長さま、パンの焼ける匂いがするでしょう。わたしはメリトイテス。パン焼き場の頭よ。'],
        ['メリトイテス', '夫は三年前、石の下敷きになって死んだの。だから、ここで働く人たちには、おなかいっぱい食べてほしいの。'],
        ['メリトイテス', 'でもね、かまどが足りないのよ。朝から晩まで焼いても追いつかない。']],
        req: { t: 'bld', k: 'bakery', n: 3 } },
      { lines: [['メリトイテス', '新しいかまど、ありがとう！ 娘のネベトも手伝ってくれてるの。'],
        ['ネベト', '母さんたら、焼いたパンに名前をつけるんですよ。「がんばれパン」とか。'],
        ['メリトイテス', 'いいじゃない。……あら、ネベトったら、最近よく港のほうばかり見てるわね。'],
        ['ネベト', 'み、見てません！'],
        ['メリトイテス', '長さま、ビールの醸造所ももうひとつお願い。お祝いごとが近い気がするのよ。']],
        req: { t: 'bld', k: 'brewery', n: 3 } },
      { lines: [['メリトイテス', 'やっぱり！ ネベトが、漁師のフイと結婚するの。'],
        ['ネベト', 'フイったら、毎朝いちばん大きな魚を、うちの戸口に置いていくんです。'],
        ['メリトイテス', '村のしきたりでね、娘は夫の家に、かごいっぱいのパンを持っていくの。村じゅうに配れるくらいの。']],
        req: { t: 'give', res: { bread: 500 } } },
      { lines: [['', 'ネベトとフイの結婚の日、村の広場にはパンの山とビールの壺が並び、夜おそくまで笛の音がひびいた。'],
        ['メリトイテス', 'あの子、幸せそうだった。……夫にも見せたかったわ。'],
        ['メリトイテス', '長さま、しばらくしたら、また来てちょうだい。きっといい知らせがあるから。']],
        req: { t: 'days', n: 90 } },
      { lines: [['', '次の季節、ネベトに男の子が生まれた。'],
        ['ネベト', 'この子の名前は「ネフェル」。「よいもの」っていう意味です。'],
        ['メリトイテス', '孫のぶんまで、もっともっとパンを焼かなくちゃ。かまどの火は、もう消さないわよ。']] },
    ] },
  { id: 'pepi', name: 'ペピ', role: '書記見習い', place: 'site', look: { skin: '#8c5a36', kilt: '#f6f2e6', arm: 'scroll', collar: ['#e8c060'] },
    appear: () => G.day >= 45, hint: 'しばらくすると会える',
    perk: { k: 'store', text: '倉の容量 +4000袋（記録が正確になった）' },
    ch: [
      { lines: [['ペピ', '長さま！ ぼく、ペピといいます。字が書けるようになりたいんです。'],
        ['ペピ', '去年、倉の穀物の数がめちゃくちゃで、みんな困ったでしょう？ ぼく、ひと粒残らず数えられる書記になりたい。'],
        ['ペピ', 'でも、パピルスもインクも、メンフィスでしか買えなくて……。']],
        req: { t: 'give', res: { grain: 300 } } },
      { lines: [['ペピ', '葦のペンと、赤と黒のインク！ ありがとうございます！'],
        ['', 'ペピは毎晩、ランプの下で、先生の書いた文字を何百回も写した。'],
        ['ペピ', '長さま、倉をもうひとつ建ててください。そこの記録を、ぜんぶぼくにやらせてほしいんです。']],
        req: { t: 'bld', k: 'granary', n: 2 } },
      { lines: [['ペピ', '倉の袋、ぜんぶ数えました！ 前の記録より、ずっと多かったんですよ。数えまちがいで、腐らせていた分があったんです。'],
        ['ペピ', '次はピラミッドの石を数えたいな。第3段まで積まれたら、石の数をぜんぶ記録に残します。']],
        req: { t: 'layer', n: 3 } },
      { lines: [['ペピ', '宰相さまの役人が、ぼくの記録を見て「よくできている」って！'],
        ['ペピ', '今日から、ぼくは本物の書記です。名前の横に、書記のしるしをつけていいんだって。'],
        ['', 'ペピの正確な記録のおかげで、倉の穀物がむだにならなくなった。']] },
    ] },
  { id: 'nefert', name: 'ネフェルト', role: '医者の娘', place: 'house', look: { skin: '#9a6440', dress: '#efe6d0', longWig: true, arm: 'point', collar: ['#2c5d8f', '#e8c060'] },
    appear: () => nBuilt('physician') >= 1, hint: '医者の家を建てると会える',
    perk: { k: 'heal', text: 'はやり病で亡くなる人 −40%・健康 +4' },
    ch: [
      { lines: [['ネフェルト', 'わたしはネフェルト。父は医者です。……でも、父の目はもうよく見えなくて。'],
        ['ネフェルト', '父の代わりに傷を縫うのは、わたし。女の医者なんて、と言う人もいるけど、気にしてないわ。'],
        ['ネフェルト', '長さま、薬草を育てたいの。ヤシの木陰なら、ミントやコリアンダーがよく育つのよ。']],
        req: { t: 'bld', k: 'palms', n: 5 } },
      { lines: [['ネフェルト', '木陰の薬草畑、もう芽が出たわ！'],
        ['ネフェルト', 'あとは蜂蜜がほしいの。蜂蜜を傷にぬると、膿まないのよ。下エジプトの養蜂の村から買えるわ。']],
        req: { t: 'give', res: { grain: 200 } } },
      { lines: [['ネフェルト', '現場で足を折った人がいたの。添え木をあてて、毎日みてるわ。もう少しで歩けるようになる。'],
        ['ネフェルト', 'でも、ひとりじゃとても足りない。医者の家をもうひとつ建てて。弟子をとりたいの。']],
        req: { t: 'bld', k: 'physician', n: 2 } },
      { lines: [['', 'ある夜、ネフェルトの父が、静かに息を引きとった。'],
        ['ネフェルト', '父は最後に、自分の道具箱をわたしにくれたの。「おまえはもう、わしより腕がいい」って。'],
        ['ネフェルト', '……弟子たちも、よくやってくれてる。父のぶんまで、ひとりでも多く助けるわ。']] },
    ] },
  { id: 'ankh', name: 'アンフ', role: '年老いた農夫', place: 'field', look: { skin: '#6a4024', kilt: '#d8d0b8', hair: '#d8d4cc', arm: 'staff', collar: ['#7a6a50'] },
    friend: { name: 'セヌウ', look: { skin: '#7a4a2a', kilt: '#e8e0cc' } },
    appear: () => G.day >= 100, hint: '種まきの季節になると会える',
    perk: { k: 'field', text: '畑の実り +8%' },
    ch: [
      { lines: [['アンフ', 'わしはアンフ。この畑を六十年耕してきた。ナイルの水は、毎年ちがう顔をしとる。'],
        ['アンフ', '長どの、わしはもう長くない。気がかりなのは、息子のセヌウのことじゃ。'],
        ['アンフ', '今年の刈り入れを、息子と並んで見届けたいのう。それまでは、くたばるわけにはいかん。']],
        req: { t: 'harvest' } },
      { lines: [['アンフ', '見たか、セヌウの鎌の入れ方を。わしの若いころにそっくりじゃ。'],
        ['セヌウ', '父さん、ほめすぎだよ。'],
        ['アンフ', '長どの、もうひとつ頼みがある。台地の労働者の墓地に、日干しレンガの小さな墓を作ってはもらえんか。'],
        ['アンフ', '砂に埋められて、ジャッカルに掘り返されるのはいやじゃ。']],
        req: { t: 'give', res: { bricks: 200 } } },
      { lines: [['アンフ', '立派な墓じゃ。偽の扉まで描いてある。ここから、わしの魂（カー）が出入りするんじゃな。'],
        ['アンフ', 'あとは「死者の書」の巻物じゃ。祠の神官に書いてもらえれば、オシリス様の前で迷わずにすむ。']],
        req: { t: 'bld', k: 'shrine', n: 1 } },
      { lines: [['', 'その年の増水がはじまるころ、アンフは眠るように亡くなった。'],
        ['セヌウ', '父さんは、巻物を胸に抱いて旅立ちました。心臓が、真実の羽根より軽いといいな。'],
        ['セヌウ', '畑は、ぼくが守ります。父さんが教えてくれた水の読み方で。']] },
    ] },
  { id: 'baki', name: 'バキ', role: 'ソリ引き組の頭', place: 'site', look: { skin: '#5e3a20', kilt: '#e8e0cc', band: '#b4442e', arm: 'up', collar: ['#b4442e'] },
    appear: () => G.pyr.phase !== 'survey', hint: 'ピラミッドの石積みが始まると会える',
    perk: { k: 'haul', text: '運搬の速さ +10%・現場のけが −30%' },
    ch: [
      { lines: [['バキ', 'よう、長！ おれはバキ。ソリ引きの「クフ王の友」組の頭だ。'],
        ['バキ', 'となりの「北の星」組とは、いつも張り合ってる。どっちが多く運ぶかってな。'],
        ['バキ', 'ソリの前の砂に水をまくと、すべりがよくなるんだ。だが水をまく壺が足りねえ。ビールの壺でいい、ビールをくれ！ ……中身は飲むけどな。']],
        req: { t: 'give', res: { beer: 400 } } },
      { lines: [['バキ', '水をまいたら、ソリがすいすいだ！ 「北の星」組の連中、目を丸くしてたぜ。'],
        ['バキ', 'だがな、昨日うちの若いのが、ソリの下敷きになりかけた。ソリが多けりゃ、一台に無理して積まずにすむ。']],
        req: { t: 'give', res: { sledges: 6 } } },
      { lines: [['バキ', '組の歌を作ったんだ。「引け、引け、王の家まで、引け、引け、星に届くまで」ってな。'],
        ['バキ', '第5段まで積んだら、組のみんなで台地の上から日の出を見ようと約束してるんだ。']],
        req: { t: 'layer', n: 5 } },
      { lines: [['', '夜明け。第5段の上に、「クフ王の友」組の男たちが並んだ。東の空から、太陽がナイルを金色に染めて昇ってきた。'],
        ['バキ', '長、聞いてくれ。宰相さまが、おれを現場の監督にするってよ。'],
        ['バキ', '組の連中は「えらくなってもバキはバキだ」って笑ってる。……おれが監督のうちは、誰ひとり死なせねえ。']] },
    ] },
  { id: 'henut', name: 'ヘヌト', role: 'ハトホル女神の歌い手', place: 'shrine', look: { skin: '#9a6440', dress: '#f6f2e6', longWig: true, band: '#3f8a5a', arm: 'up', collar: ['#e8c060', '#3f8a5a', '#2c5d8f'] },
    appear: () => nBuilt('shrine') >= 1, hint: '祠を建てると会える',
    perk: { k: 'grief', text: '仲間の死の悲しみが早くいえる・士気 +3' },
    ch: [
      { lines: [['ヘヌト', 'わたしはヘヌト。ハトホル女神の歌い手です。シストルムを鳴らして、神さまをお慰めするの。'],
        ['ヘヌト', '現場で亡くなった人たちのことが、ずっと気になっていて。'],
        ['ヘヌト', '家族が遠い村にいる人は、誰にも供物をもらえない。それでは、あの世でおなかをすかせてしまうわ。']],
        req: { t: 'give', res: { bread: 300, beer: 300 } } },
      { lines: [['ヘヌト', '供物台にパンとビールを並べたら、仲間の人たちが集まってきて、ひとりずつ名前を呼んだの。'],
        ['ヘヌト', '名前を呼ばれるかぎり、その人はいなくならない。……そう言われているわ。'],
        ['ヘヌト', '台地の墓地の近くにも、祈る場所がほしいの。祠をもうひとつ建ててくれないかしら。']],
        req: { t: 'bld', k: 'shrine', n: 2 } },
      { lines: [['ヘヌト', '墓地の祠の壁に、亡くなった人の名前を刻んだの。'],
        ['ヘヌト', '次の収穫祭で、みんなのために歌いたい。祭りの日まで、待っていてね。']],
        req: { t: 'fest' } },
      { lines: [['', '収穫祭の夜。ヘヌトの歌声とシストルムの音が、台地の墓地までひびいた。'],
        ['ヘヌト', '歌のあとで、ある男の人が来たの。「兄さんの名前を呼んでくれて、ありがとう」って。'],
        ['ヘヌト', 'これからも、毎年歌うわ。名前を刻む場所は、まだたくさんあるから。']] },
    ] },
  { id: 'ipuy', name: 'イプイ', role: 'レンガ場の少年', place: 'bricks', look: { skin: '#8c5a36', kilt: '#e8e0cc', s: 0.8, collar: ['#a08060'] },
    friend: { name: 'ネブ', look: { skin: '#6a4024', kilt: '#d8d0b8', arm: 'staff' } },
    appear: () => G.day >= 200, hint: '最初の年の半ばに会える',
    perk: { k: 'bricks', text: '日干しレンガを作る速さ +15%' },
    ch: [
      { lines: [['ネブ', '長、この子はイプイ。賦役で来ていた父親が、事故で死んじまってな。帰る家もないんだ。'],
        ['イプイ', 'ぼく、働けます。泥をこねるのは得意です。'],
        ['ネブ', 'うちで面倒をみてもいいんだが、なにせ狭くてな。……長、家並みをもう少し建ててくれんか。']],
        req: { t: 'bld', k: 'house', n: 12 } },
      { lines: [['イプイ', 'ネブおじさんの家、屋根の上で寝ると星がよく見えるんだ。'],
        ['ネブ', 'こいつ、型にレンガを詰めるのがうまくてな。泥とわらの混ぜ具合を、手でわかってやがる。'],
        ['ネブ', 'レンガ場をもうひとつ、こいつに任せてみたいんだ。']],
        req: { t: 'bld', k: 'brickworks', n: 2 } },
      { lines: [['イプイ', '長さま、見て！ レンガに、父さんの名前の印を押したんだ。'],
        ['ネブ', '……長。こいつを、正式にうちの子にしたいんだが。祝いの席を設けてやりたくてな。']],
        req: { t: 'give', res: { grain: 200 } } },
      { lines: [['', 'イプイはネブの息子になった。書記のペピが、養子の証文を書いた。'],
        ['イプイ', '父さんの作ったレンガは、ピラミッドの坂になってる。ぼくのレンガも、いっしょにね。'],
        ['ネブ', 'おまえのほうが、もうおれより上手だよ。']] },
    ] },
];

// ---------- 状態 ----------
function villInit() { if (!G.vill) G.vill = {}; if (!G.perks) G.perks = {}; for (const v of VILL) if (!G.vill[v.id]) G.vill[v.id] = { ch: 0, start: 0, done: false, told: false }; }
function perk(k) { return G.perks && G.perks[k]; }
function villState(v) {
  const s = G.vill[v.id];
  if (s.done) return { kind: 'done' };
  if (s.ch === 0) return v.appear() ? { kind: 'ready' } : { kind: 'locked' };
  const r = v.ch[s.ch - 1].req, p = reqProg(r, s);
  return { kind: p.ok ? 'ready' : 'wait', req: r, p };
}
function villReadyCount() { if (!G.vill) return 0; return VILL.filter(v => villState(v).kind === 'ready').length; }
function villCheck() {
  if (!G || !G.vill || G.tutOn) return;
  for (const v of VILL) {
    const s = G.vill[v.id], st = villState(v);
    if (st.kind === 'ready' && !s.told) { s.told = true; log(s.ch === 0 ? `${v.role}の${v.name}が、長に話したいことがあるようだ。（👥 村人たち）` : `${v.name}の頼みごとが叶った。話しかけてみよう。（👥 村人たち）`, 'good'); }
  }
  const b = document.querySelector('#tabs [data-p="vill"]');
  if (b) { const n = villReadyCount(); b.innerHTML = '👥 村人たち' + (n ? ` <i class="badge">${n}</i>` : ''); }
}

// ---------- 村人たちの画面 ----------
function panelVill() {
  let h = `<h2>👥 村人たち</h2><p class="desc">話しかけて、頼みごとを叶えると物語が進む。最後まで進むと、村が少し強くなる。</p>`;
  for (const v of VILL) {
    const s = G.vill[v.id], st = villState(v);
    const face = UI.faces && UI.faces[v.id] ? `<img class="face" src="${UI.faces[v.id]}">` : '';
    if (st.kind === 'locked') { h += `<div class="vcard locked"><div class="face q">？</div><div><b>？？？</b><br><small>${v.hint}</small></div></div>`; continue; }
    const chN = v.ch.length, prog = Math.min(s.ch, chN);
    h += `<div class="vcard ${st.kind}">${face}<div class="vtxt"><b>${v.name}</b> <small>${v.role}</small><div class="chs">${'●'.repeat(prog)}${'○'.repeat(chN - prog)}</div>`;
    if (st.kind === 'done') h += `<small class="perk">✦ ${v.perk.text}</small>`;
    else if (st.kind === 'wait') h += `<small>頼みごと：<b>${reqText(st.req)}</b><br>${st.p.txt}</small>`;
    else h += `<small class="readyt">${s.ch === 0 ? '話したそうにしている' : st.p && st.p.give ? `頼みごと：${reqText(st.req)}（渡せる）` : '頼みごとが叶った！'}</small>`;
    h += `</div><button data-act="talk" data-v="${v.id}" ${st.kind === 'wait' ? 'class="soft"' : ''}>${st.kind === 'ready' ? '💬 話す' : st.kind === 'done' ? 'ふりかえる' : '話す'}</button></div>`;
  }
  const done = VILL.filter(v => G.vill[v.id].done).length;
  h += `<p class="note">物語を終えた村人 ${done} / ${VILL.length}</p>`;
  return h;
}

// ---------- 話しかける ----------
function talkTo(id) {
  const v = VILL.find(x => x.id === id), s = G.vill[id], st = villState(v);
  let lines, after = null;
  if (st.kind === 'ready') {
    if (s.ch > 0 && st.req.t === 'give') for (const k in st.req.res) G.res[k] -= st.req.res[k];
    const c = v.ch[s.ch]; lines = c.lines.slice();
    after = () => {
      s.ch++; s.start = G.day; s.told = false;
      if (!c.req) { s.done = true; G.perks[v.perk.k] = true; log(`${v.name}の物語が終わった。✦ ${v.perk.text}`, 'big'); }
      else log(`${v.name}の頼みごと：${reqText(c.req)}`, 'info');
    };
    if (!c.req) lines.push(['', `✦ ${v.perk.text}`]);
  } else if (st.kind === 'wait') {
    lines = [[v.name, waitLine(v, st)]];
  } else {
    lines = [[v.name, doneLine(v)]];
  }
  TALK.open(v, lines, after);
}
function waitLine(v, st) {
  const r = st.req;
  if (r.t === 'give') return `${reqText(r).replace('をわたす', '')}、そろったら持ってきてくれるかい。`;
  if (r.t === 'days') return 'もう少し待っていて。まだ、知らせはないの。';
  return `長さま、「${reqText(r)}」のこと、よろしくお願いします。（${st.p.txt}）`;
}
function doneLine(v) {
  return ({ ini: 'ケティのやつ、今日もいい石を切っとるよ。', merit: 'ネフェル坊やったら、もうパンの耳をかじるのよ。', pepi: '今日の石の数も、ちゃんと記録しました！', nefert: '今日は三人の傷を縫ったわ。みんな元気よ。',
    ankh: '（セヌウ）父さんの畑は、今年もよく実りました。', baki: '今日もけが人なしだ、長！', henut: '今夜も、名前を呼びながら歌うわ。', ipuy: 'ぼくのレンガ、もう何万個になったかな。' })[v.id];
}

const TALK = {
  open(v, lines, after) {
    const el = $('#event');
    UI.ev = { id: 'talk', t: 0, wasPaused: UI.paused }; UI.paused = true; updateTop();
    let i = 0;
    $('#evTitle').textContent = `${v.name}（${v.role}）`; $('#evCh').style.display = 'none'; $('#evRes').style.display = 'block';
    const show = () => {
      const [who, text] = lines[i], last = i === lines.length - 1;
      $('#evText').innerHTML = (who ? `<span class="who">${who === v.name || (v.friend && who === v.friend.name) ? who : who}</span>` : '') + `<span class="${who ? '' : 'narr'}">${text}</span>`;
      $('#evRes').innerHTML = `<button id="evOk">${last ? 'とじる' : '▶ つづき'}</button> <small class="pg">${i + 1} / ${lines.length}</small>`;
      $('#evOk').onclick = () => { if (last) { if (after) after(); EVUI.close(); if (UI.panel && UI.panel.kind === 'vill') renderPanel(); villCheck(); } else { i++; show(); } };
      UI.ev.speaker = who;
    };
    show(); el.style.display = 'flex';
    const t0 = performance.now(), cv = $('#evPic'), loop = (now) => {
      if (!UI.ev || UI.ev.id !== 'talk') return;
      const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      MOVIE.paint(cv.getContext('2d'), 'talk', (now - t0) / 1000, cv.width / 1600, { v, speaker: UI.ev.speaker });
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  },
};
// 顔の絵（村人たちの画面用）
function makeFaces() {
  UI.faces = {};
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  for (const v of VILL) { MOVIE.paint(g, "face", 1, 128 / 900, { v }); UI.faces[v.id] = c.toDataURL(); }
}
