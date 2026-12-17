// ============================================================
// 段階3で増えた出来事（家族・後継者・コレクション・財団・社交クラブ・名誉）
// ============================================================
(function () {
  const cl = v => Math.max(0, Math.min(100, v));
  const ch = (s, c) => NA.s3.childById(s, c.cid);
  const kids = s => (s.family ? s.family.children.filter(c => !c.gone) : []);
  const sp = s => s.family && s.family.spouse;
  const TR = () => NA.FAMILY.CHILD_TRAITS;
  const queued = () => false;

  NA.EVENTS.push(
    // ---------------- 子ども ----------------
    {
      id: 'child_born', cat: '家族', title: '新しい家族', major: true, cooldown: 0, weight: 0, cond: queued, setup: () => null,
      text: (s, c) => { const k = ch(s, c); return `家族に新しい命が加わった。小さな手が、あなたの指をぎゅっと握る。名前は「${k ? k.mei : ''}」に決めた。`; },
      choices: [
        { label: '1か月、仕事を休んでそばにいる', hint: '今月は視察できない・親子の絆＋・配偶者の絆＋', effect: (s, c, fx) => { s.flags.restThisMonth = true; const k = ch(s, c); if (k) k.bond = cl(k.bond + 12); if (sp(s)) sp(s).bond = cl(sp(s).bond + 10); fx.happy(s, 10); fx.stress(s, -10); return '夜泣きで眠れない日々。それでも、人生でいちばん穏やかな1か月だった。'; } },
        { label: 'お祝いだけして、仕事に戻る', hint: '', effect: (s, c, fx) => { fx.happy(s, 6); if (sp(s)) sp(s).bond = cl(sp(s).bond - 4); return '病院から会社へ直行した。携帯の待ち受けは、もう赤ちゃんの写真だ。'; } },
      ],
    },
    {
      id: 'child_teen', cat: '家族', title: '15歳の春', cooldown: 0, weight: 0, cond: queued, setup: () => null,
      text: (s, c) => { const k = ch(s, c); if (!k) return ''; const T = TR()[k.trait]; return `${k.mei}が15歳になった。最近、口数が減ったが、目つきが大人びてきた。どうやら「${T.name}」な子に育ちつつある。${T.desc}`; },
      choices: [
        { label: 'じっくり話を聞く', hint: '親子の絆＋', effect: (s, c, fx) => { const k = ch(s, c); if (k) k.bond = cl(k.bond + 10); return '夜中まで話し込んだ。進路のこと、友だちのこと、そしてあなたの仕事のこと。'; } },
        { label: '厳しくしつける', hint: '経営の素質＋・親子の絆－', effect: (s, c, fx) => { const k = ch(s, c); if (k) { k.bond = cl(k.bond - 8); k.stats.business += 4; k.stats.negotiation += 3; if (k.trait === 'prodigal' && fx.chance(0.4)) k.trait = 'steady'; } return '「お前のためだ」。ドアが乱暴に閉まった。'; } },
        { label: '好きにさせる', hint: '感性＋', effect: (s, c, fx) => { const k = ch(s, c); if (k) { k.stats.eye += 4; k.stats.charm += 2; } return 'ギターを買ってやった。部屋から下手くそな音が聞こえてくる。'; } },
      ],
    },
    {
      id: 'child_path', cat: '家族', title: '進路相談', cooldown: 0, weight: 0, cond: queued, setup: () => null,
      text: (s, c) => { const k = ch(s, c); return `${k ? k.mei : ''}が18歳。進路の相談に来た。「大学に行くべきかな。それとも……」`; },
      choices: [
        { label: '国内の大学へ', hint: '400万円・能力値＋', req: s => s.personal.cash >= 4e6, reqText: '個人の現金400万円', effect: (s, c, fx) => { fx.pcash(s, -4e6); const k = ch(s, c); if (k) { for (const x of ['business', 'charm', 'negotiation', 'eye']) k.stats[x] += 4; k.bond = cl(k.bond + 3); } return '合格発表の掲示板の前で、二人で跳びあがった。'; } },
        { label: '海外の名門大学へ留学させる', hint: '3000万円・能力値＋＋・視野が広がる', req: s => s.personal.cash >= 3e7, reqText: '個人の現金3000万円', effect: (s, c, fx) => { fx.pcash(s, -3e7); const k = ch(s, c); if (k) { for (const x of ['business', 'charm', 'negotiation', 'eye']) k.stats[x] += 8; k.bond = cl(k.bond - 3); } return '空港の出発ゲートで、振り返らずに手だけ振っていった。'; } },
        { label: '本人の好きにさせる', hint: '', effect: (s, c, fx) => { const k = ch(s, c); if (k) { k.bond = cl(k.bond + 6); k.stats.eye += 3; } return '「自分で決める」。その顔は、22歳のあなたに少し似ていた。'; } },
      ],
    },
    {
      id: 'child_join', cat: '家族', title: '22歳の決断', major: true, cooldown: 0, weight: 0, cond: queued, setup: () => null,
      text: (s, c) => { const k = ch(s, c); if (!k) return ''; return `${k.mei}が22歳になった。${k.bond >= 50 && k.trait !== 'artist' ? '「会社を手伝いたい」と言ってきた。' : k.trait === 'artist' ? '「自分の道で生きていきたい」と言う。' : '将来について、まだ迷っているようだ。'}`; },
      choices: [
        { label: '会社に入れる', hint: '部下になり、責任者に任命できる', req: (s, c) => { const k = ch(s, c); return k && k.bond >= 35 && !(k.trait === 'artist' && k.bond < 70); }, reqText: '親子の絆35以上（芸術肌の子は70以上）', effect: (s, c, fx) => { const k = ch(s, c); NA.s3.childToStaff(s, k); fx.chron(s, `${s.player.sei} ${k.mei}が会社に入った`); return '入社式。新入社員の列のなかで、いちばん緊張しているのがわが子だった。'; } },
        { label: 'よその会社で修行させる', hint: '数年かけて経営の力が伸びる。あとで呼び戻せる', effect: (s, c, fx) => { const k = ch(s, c); if (k) { k.path = 'outside'; k.bond = cl(k.bond + 2); } return '「親の七光りじゃないって、証明してくる」'; } },
        { label: '好きな道を応援する', hint: '親子の絆＋', effect: (s, c, fx) => { const k = ch(s, c); if (k) { k.path = 'free'; k.bond = cl(k.bond + 10); } fx.happy(s, 3); return '背中を押してやった。少し寂しいが、誇らしい。'; } },
      ],
    },
    {
      id: 'prodigal_scandal', cat: '家族', title: '週刊誌のスクープ', cooldown: 30, weight: 1.4,
      cond: s => kids(s).some(k => k.trait === 'prodigal' && k.age >= 18),
      setup: (s, fx) => { const k = fx.pick(kids(s).filter(k => k.trait === 'prodigal' && k.age >= 18)); return { cid: k.id }; },
      text: (s, c) => { const k = ch(s, c); return `「${s.player.sei}グループ御曹司、高級クラブで一晩数百万円」。${k ? k.mei : ''}の豪遊が週刊誌に載った。`; },
      choices: [
        { label: '記事をもみ消す', hint: '3000万円・世間の目＋', req: s => s.personal.cash >= 3e7, reqText: '個人の現金3000万円', effect: (s, c, fx) => { fx.pcash(s, -3e7); fx.attention(s, 4); return '続報は出なかった。だが、記者は名刺を置いていった。'; } },
        { label: '本人に謝罪させる', hint: '庶民の評判－・親子の絆－・更生するかも', effect: (s, c, fx) => { fx.rep(s, 'common', -3); const k = ch(s, c); if (k) { k.bond = cl(k.bond - 10); if (fx.chance(0.35)) { k.trait = 'steady'; return '頭を下げる姿に、少しだけ大人の顔が見えた。夜遊びはぴたりと止んだ。'; } } return '会見でふてくされた顔が映り、さらに叩かれた。'; } },
        { label: '仕送りを止めて突き放す', hint: '親子の絆－－・後継者から外れる', effect: (s, c, fx) => { const k = ch(s, c); if (k) { k.bond = cl(k.bond - 25); k.wealth = 0; if (s.family.heirId === k.id) s.family.heirId = null; } fx.rep(s, 'common', 2); return '「勝手にしろ」。電話は向こうから切れた。'; } },
      ],
    },
    {
      id: 'heir_rivalry', cat: '家族', title: '兄弟の後継争い', cooldown: 60, weight: 1.2,
      cond: s => kids(s).filter(k => k.age >= 22).length >= 2 && !s.family.heirId,
      setup: () => ({}),
      text: (s) => `子どもたちの間で「誰が会社を継ぐのか」がぎくしゃくしている。正月の食卓が、妙に静かだった。`,
      choices: [
        { label: '家族会議を開く', hint: 'ストレス＋・全員の絆＋', effect: (s, c, fx) => { fx.stress(s, 6); for (const k of kids(s)) k.bond = cl(k.bond + 5); return '言いたいことを言い合った。最後は、みんなで笑っていた。'; } },
        { label: 'まだ決めないと宣言する', hint: '', effect: (s, c, fx) => { for (const k of kids(s)) if (k.age >= 22) k.bond = cl(k.bond - 3); return '「父さん（母さん）はずるい」と言われた。'; } },
      ],
    },
    // ---------------- 配偶者 ----------------
    {
      id: 'spouse_neglect', cat: '家族', title: '最近、家で顔を見ない', cooldown: 18, weight: 1.6,
      cond: s => sp(s) && sp(s).bond < 40,
      setup: () => ({}),
      text: (s) => `${sp(s).name}に言われた。「最後に一緒に夕飯を食べたの、いつか覚えてる？」`,
      choices: [
        { label: '週末に二人で温泉へ', hint: '30万円・今月は視察できない・絆＋＋', req: s => s.personal.cash >= 3e5, reqText: '個人の現金30万円', effect: (s, c, fx) => { fx.pcash(s, -3e5); s.flags.restThisMonth = true; sp(s).bond = cl(sp(s).bond + 16); fx.stress(s, -8); return '湯けむりの向こうで、久しぶりに声をあげて笑った。'; } },
        { label: '高価な贈り物をする', hint: '200万円・絆＋', req: s => s.personal.cash >= 2e6, reqText: '個人の現金200万円', effect: (s, c, fx) => { fx.pcash(s, -2e6); sp(s).bond = cl(sp(s).bond + 7); return '「ありがとう。でも、欲しいのはこれじゃないの」'; } },
        { label: '「今が勝負どころなんだ」', hint: '絆－', effect: (s, c, fx) => { sp(s).bond = cl(sp(s).bond - 8); return '返事はなかった。'; } },
      ],
    },
    {
      id: 'divorce_crisis', cat: '家族', title: '離婚の危機', major: true, cooldown: 0, weight: 0, cond: queued, setup: () => null,
      text: (s) => `テーブルの上に、記入済みの離婚届が置いてあった。${sp(s) ? sp(s).name : ''}は、もう決めた顔をしている。`,
      choices: [
        { label: '本気で向き合う（しばらく仕事を減らす）', hint: '今月は視察できない・ストレス＋・絆＋＋', effect: (s, c, fx) => { s.flags.restThisMonth = true; fx.stress(s, 12); if (sp(s)) sp(s).bond = cl(sp(s).bond + 30); return '会社を部下に任せ、毎晩家に帰った。離婚届は、引き出しの奥にしまわれた。'; } },
        { label: '夫婦カウンセリングに通う', hint: '500万円・絆＋', req: s => s.personal.cash >= 5e6, reqText: '個人の現金500万円', effect: (s, c, fx) => { fx.pcash(s, -5e6); if (sp(s)) sp(s).bond = cl(sp(s).bond + 18); return '少しずつ、言葉が戻ってきた。'; } },
        { label: '離婚に応じる', hint: '個人の現金の半分を渡す・幸福度－－', effect: (s, c, fx) => { const half = Math.max(0, s.personal.cash / 2); fx.pcash(s, -half); const n = sp(s) ? sp(s).name : ''; s.family.spouse = null; s.family.divorces++; fx.happy(s, -18); for (const k of kids(s)) k.bond = cl(k.bond - 15); fx.chron(s, `${n}と離婚した`, true); return `財産分与で${fx.fmt(half)}を渡した。家が、急に広くなった。`; } },
      ],
    },
    {
      id: 'anniversary', cat: '家族', title: '結婚記念日', cooldown: 40, weight: 1.3,
      cond: s => sp(s) && s.turn - (sp(s).married || 0) >= 12,
      setup: () => ({}),
      text: (s) => `来週は${sp(s).name}との結婚記念日だ。${Math.floor((s.turn - (sp(s).married || 0)) / 12)}年目になる。`,
      choices: [
        { label: '思い出のレストランで食事', hint: '20万円・絆＋', req: s => s.personal.cash >= 2e5, reqText: '個人の現金20万円', effect: (s, c, fx) => { fx.pcash(s, -2e5); sp(s).bond = cl(sp(s).bond + 8); fx.happy(s, 4); return '初めてのデートと同じ席が、空いていた。'; } },
        { label: '海外旅行をプレゼント', hint: '500万円・絆＋＋・今月は視察できない', req: s => s.personal.cash >= 5e6, reqText: '個人の現金500万円', effect: (s, c, fx) => { fx.pcash(s, -5e6); s.flags.restThisMonth = true; sp(s).bond = cl(sp(s).bond + 15); fx.happy(s, 7); fx.stress(s, -12); return '地中海の夕日を、二人で黙って眺めた。'; } },
        { label: 'うっかり忘れていた', hint: '絆－－', effect: (s, c, fx) => { sp(s).bond = cl(sp(s).bond - 12); return '冷蔵庫に、手つかずのケーキが残っていた。'; } },
      ],
    },
    // ---------------- コレクション ----------------
    {
      id: 'fake_reveal', cat: '暮らし', title: '偽物だった', cooldown: 0, weight: 0, cond: queued, setup: () => null,
      text: (s, c) => `${c.donated ? '寄贈しようとした' : '手放そうとした'}「${c.name}」は、精巧な偽物だった。${NA.engine.fmt(c.paid)}で落札した品だ。業界では、もう噂になっている。`,
      choices: [
        { label: '笑い話にする', hint: '', effect: (s, c, fx) => { fx.happy(s, -3); fx.stat(s, 'eye', 1); return '「いい勉強代だった」。次はもっと目を凝らそう。'; } },
        { label: '出品者を訴える', hint: '200万円・取り戻せるかも', req: s => s.personal.cash >= 2e6, reqText: '個人の現金200万円', effect: (s, c, fx) => { fx.pcash(s, -2e6); if (fx.chance(0.4)) { fx.pcash(s, Math.round(c.paid * 0.6)); return `裁判に勝ち、${fx.fmt(Math.round(c.paid * 0.6))}が戻ってきた。`; } return '出品者は行方をくらましていた。'; } },
      ],
    },
    {
      id: 'horse_g1', cat: '暮らし', title: '師走の大レース', major: true, cooldown: 0, weight: 0, cond: queued, setup: () => null,
      text: (s, c) => { const it = (s.collection || []).find(x => x.id === c.iid); return `年末の大レース「灯浦記念」。あなたの${it ? it.name : '愛馬'}が、ゲートに入った。${c.win ? '最後の直線、外から一気に伸びてくる——！' : '最後の直線、懸命に追うが——。'}`; },
      choices: [
        { label: '見届ける', hint: '', effect: (s, c, fx) => {
          const it = (s.collection || []).find(x => x.id === c.iid);
          if (!c.win || !it) { fx.happy(s, 1); return 'あと一歩、届かなかった。それでも、胸が熱くなった。'; }
          const prize = NA.COLLECT.PRIZE[it.grade] * 3; fx.pcash(s, prize); it.horse.wins++; fx.happy(s, 12); fx.rep(s, 'elite', 6); fx.attention(s, 6);
          const n = s.honors.filter(h => h.type === 'g1').length + 1;
          if (!s.honors.some(h => h.type === 'g1' && h.name.includes(it.name))) fx.honor(s, `G1制覇（${it.name}）${n > 1 ? `・${n}勝目` : ''}`, 'g1', `${it.name}が灯浦記念を制した。口取り写真の真ん中で、あなたは泣いていた`);
          return `優勝！ 賞金${fx.fmt(prize)}。スタンドが揺れた。`;
        } },
      ],
    },
    {
      id: 'kura_find', cat: '暮らし', title: '古い蔵の掘り出し物', cooldown: 48, weight: 1.0,
      cond: s => s.player.stats.eye >= 35 && s.personal.cash >= 1e6,
      setup: (s, fx) => ({ price: 1e6 * (1 + Math.floor(Math.random() * 5)), real: fx.chance(0.25 + s.player.stats.eye / 250) }),
      text: (s, c) => `取り壊し寸前の旧家の蔵から出た古い掛け軸を、「${NA.engine.fmt(c.price)}でどうか」と持ちかけられた。${s.player.stats.eye >= 60 ? (c.real ? '筆の勢いが本物に見える。' : '落款がどうも怪しい。') : '本物かどうか、見当がつかない。'}`,
      choices: [
        { label: '買う', hint: '目利きしだい', req: (s, c) => s.personal.cash >= c.price, reqText: '個人の現金が足りない', effect: (s, c, fx) => {
          fx.pcash(s, -c.price);
          const it = { id: s.nextItemId++, cat: 'antique', grade: c.real ? 3 : 0, name: '旧家の蔵の掛け軸', base: c.real ? c.price * (15 + Math.random() * 30) : c.price, paid: c.price, bought: s.turn, fake: !c.real, revealed: false, trend: 1 };
          s.collection.push(it);
          return c.real ? '鑑定士が声を震わせた。「これは……とんでもない品ですよ」' : '家に飾った。なかなか味がある……気がする。';
        } },
        { label: 'やめておく', hint: '', effect: () => '「またの機会に」と頭を下げた。' },
      ],
    },
    {
      id: 'art_theft', cat: '暮らし', title: '邸宅に泥棒', cooldown: 80, weight: 0.6,
      cond: s => (s.collection || []).filter(x => x.cat === 'art' || x.cat === 'watch').length >= 3,
      setup: (s, fx) => { const it = fx.pick(s.collection.filter(x => x.cat === 'art' || x.cat === 'watch')); return { iid: it.id, name: it.name }; },
      text: (s, c) => `夜中に警報が鳴った。「${c.name}」が狙われている！`,
      choices: [
        { label: '警備会社に最新の防犯を頼む', hint: '1000万円・盗まれない', req: s => s.personal.cash >= 1e7, reqText: '個人の現金1000万円', effect: (s, c, fx) => { fx.pcash(s, -1e7); return '犯人は塀を越えたところで取り押さえられた。'; } },
        { label: '運にまかせる', hint: '盗まれるかも', effect: (s, c, fx) => { if (fx.chance(0.5)) { const i = s.collection.findIndex(x => x.id === c.iid); if (i >= 0) s.collection.splice(i, 1); fx.happy(s, -6); return `「${c.name}」は、額縁ごと消えていた。`; } return '犯人は何も取らずに逃げていった。'; } },
      ],
    },
    {
      id: 'wine_night', cat: '暮らし', title: '特別な夜', cooldown: 36, weight: 1.0,
      cond: s => (s.collection || []).filter(x => x.cat === 'wine').length >= 2,
      setup: () => ({}),
      text: () => '大事な客人が家に来る。ワインセラーの奥のとっておきを開けようか。',
      choices: [
        { label: 'いちばん良い一本を開ける', hint: '富裕層の評判＋・人脈の好感度＋', effect: (s, c, fx) => { const w = s.collection.filter(x => x.cat === 'wine').sort((a, b) => b.grade - a.grade)[0]; s.collection.splice(s.collection.indexOf(w), 1); fx.rep(s, 'elite', 3 + w.grade); for (const k of s.contacts) k.favor = Math.min(100, k.favor + 3); return `「${w.name}」の栓が抜けた瞬間、部屋の空気が変わった。`; } },
        { label: 'ふだんの一本で', hint: '', effect: () => '楽しい夜だった。とっておきは、もう少し寝かせておこう。' },
      ],
    },
    // ---------------- 財団・クラブ ----------------
    {
      id: 'foundation_breakthrough', cat: '社会', title: '研究が実を結んだ', major: true, cooldown: 0, weight: 0, cond: queued, setup: () => null,
      text: (s) => `${s.foundation ? s.foundation.name : '財団'}が支援してきた研究チームが、世界的な発見を発表した。記者会見で、教授があなたの名前を挙げて礼を述べた。`,
      choices: [
        { label: '会見に同席する', hint: '名誉・評判＋', effect: (s, c, fx) => { fx.rep(s, 'elite', 8); fx.rep(s, 'common', 5); fx.attention(s, 6); fx.honor(s, '研究の実り', 'research', `${s.foundation ? s.foundation.name : '財団'}の支援した研究が、世界的な成果をあげた`); return 'フラッシュの中、教授と固い握手を交わした。'; } },
        { label: '研究者だけを讃える', hint: '名誉・庶民の評判＋＋', effect: (s, c, fx) => { fx.rep(s, 'common', 8); fx.rep(s, 'elite', 4); fx.honor(s, '研究の実り', 'research', `${s.foundation ? s.foundation.name : '財団'}の支援した研究が、世界的な成果をあげた`); return '「主役は研究者です」。その一言が、かえって評判になった。'; } },
      ],
    },
    {
      id: 'club_chair', cat: '社会', title: '錦会の会長に', major: true, cooldown: 0, weight: 0, cond: queued, setup: () => null,
      text: () => '錦会の長老たちから「次の会長を引き受けてほしい」と頭を下げられた。灯浦の財界の顔になる、ということだ。',
      choices: [
        { label: '引き受ける', hint: '名誉・業界内と政界の評判＋・仕事量＋', effect: (s, c, fx) => { fx.honor(s, '錦会 会長（財界の重鎮）', 'chair', '錦会の会長に選ばれ、灯浦財界の重鎮と呼ばれるようになった'); fx.rep(s, 'industry', 8); fx.rep(s, 'politics', 6); fx.stress(s, 6); return '就任のあいさつで、屋台を引いていたころの話をした。会場が静まり返った。'; } },
        { label: '若い人に譲る', hint: '業界内の評判＋', effect: (s, c, fx) => { fx.rep(s, 'industry', 4); return '「私はまだ、現場の人間ですから」'; } },
      ],
    },
    // ---------------- 名誉 ----------------
    {
      id: 'keieisha', cat: '社会', title: '今年の経営者', cooldown: 120, weight: 1.2,
      cond: s => NA.engine.companyValue(s) >= 1e9 && s.rep.industry >= 35 && !s.honors.some(h => h.type === 'keieisha'),
      setup: () => ({}),
      text: () => '経済誌の「今年の経営者」に選ばれた。授賞式でスピーチをしてほしいという。',
      choices: [
        { label: '堂々とスピーチする', hint: '名誉・業界内の評判＋・世間の目＋', effect: (s, c, fx) => { fx.honor(s, '今年の経営者', 'keieisha', '経済誌の「今年の経営者」に選ばれた'); fx.rep(s, 'industry', 6); fx.attention(s, 5); return '会場の拍手が、いつまでも鳴りやまなかった。'; } },
        { label: '社員を壇上に上げる', hint: '名誉・全事業の士気＋', effect: (s, c, fx) => { fx.honor(s, '今年の経営者', 'keieisha', '経済誌の「今年の経営者」に選ばれた'); for (const b of s.businesses) b.morale = cl(b.morale + 6); return '店長たちが照れくさそうに並んだ。いい写真が撮れた。'; } },
      ],
    },
    {
      id: 'ranju', cat: '社会', title: '藍綬褒章の内示', major: true, cooldown: 120, weight: 1.5,
      cond: s => s.player.age >= 55 && s.turn >= 240 && s.rep.industry >= 40 && !s.honors.some(h => h.type === 'ranju') && !((s.flags.scandalUntil || 0) > s.turn),
      setup: () => ({}),
      text: () => '長年の事業を通じて地域の産業に尽くしたとして、藍綬褒章の内示が届いた。',
      choices: [
        { label: '謹んで受ける', hint: '名誉', effect: (s, c, fx) => { fx.honor(s, '藍綬褒章', 'ranju', '藍綬褒章を受章した'); fx.happy(s, 8); fx.rep(s, 'industry', 5); return '伝達式の朝、仕立てたばかりの燕尾服に袖を通した。'; } },
        { label: '辞退する', hint: '庶民の評判＋', effect: (s, c, fx) => { fx.rep(s, 'common', 6); return '「勲章のために働いてきたわけじゃない」。その言葉が新聞に載った。'; } },
      ],
    },
    {
      id: 'kyokujitsu', cat: '社会', title: '叙勲の知らせ', major: true, cooldown: 120, weight: 2,
      cond: s => s.player.age >= 65 && NA.engine.companyValue(s) >= 1e10 && s.rep.politics >= 30 && !s.honors.some(h => h.type === 'kyokujitsu') && !((s.flags.scandalUntil || 0) > s.turn),
      setup: () => ({}),
      text: () => '春の叙勲で、旭日小綬章を受けることが決まった。経済の発展に尽くした功績、とある。',
      choices: [
        { label: '家族と式に臨む', hint: '名誉・家族の絆＋', effect: (s, c, fx) => { fx.honor(s, '旭日小綬章', 'kyokujitsu', '旭日小綬章を受章した'); fx.happy(s, 12); if (s.family) { if (s.family.spouse) s.family.spouse.bond = cl(s.family.spouse.bond + 8); for (const k of s.family.children) k.bond = cl(k.bond + 6); } return '記念写真の真ん中で、家族があなたを囲んでいた。'; } },
        { label: '一人で受ける', hint: '名誉', effect: (s, c, fx) => { fx.honor(s, '旭日小綬章', 'kyokujitsu', '旭日小綬章を受章した'); fx.happy(s, 6); return '勲章は思ったより重かった。'; } },
      ],
    },
    {
      id: 'doctor', cat: '社会', title: '名誉博士号', cooldown: 120, weight: 1.5,
      cond: s => !s.honors.some(h => h.type === 'doctor') && ((s.donations.byType.alma || 0) >= 1e9 || ((s.donations.byType.alma || 0) >= 3e8 && (s.contacts || []).some(c => c.cid === 'professor'))),
      setup: () => ({}),
      text: () => '灯浦大学から、名誉博士号を贈りたいという申し出があった。卒業式で記念講演をしてほしいという。',
      choices: [
        { label: '講演を引き受ける', hint: '名誉・富裕層の評判＋', effect: (s, c, fx) => { fx.honor(s, '灯浦大学 名誉博士', 'doctor', '灯浦大学から名誉博士号を贈られた'); fx.rep(s, 'elite', 5); s.bonus.talent = (s.bonus.talent || 0) + 1; return '「失敗しても、屋台からやり直せばいい」。学生たちが笑い、そして泣いた。'; } },
      ],
    },
  );
})();
