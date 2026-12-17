// ============================================================
// 人脈カード（すべて架空の人物）
//  頼みごとは好感度を使う。頼みすぎると冷える。贈り物やパーティーで温まる。
//  ask.effect(s, fx, card) → 結果の文。ask.req(s) で条件。
// ============================================================
(function () {
  const best = (s, f) => s.businesses.filter(f || (() => true)).sort((a, b) => b.sites.length - a.sites.length)[0];
  const cl = (v) => Math.max(0, Math.min(100, v));

  NA.CONTACTS = [
    {
      id: 'friend', name: '佐伯 大地', title: '高校の同級生・工務店の二代目', icon: '友', color: '#6c8a5a', party: 'common',
      desc: '屋台を出すとき、のぼりを無料で作ってくれた幼なじみ。金も力もないが、本音を言ってくれる。',
      asks: [
        { id: 'talk', name: '飲みに行って愚痴を聞いてもらう', cost: 8, cooldown: 3, desc: 'ストレスが下がる', effect: (s, fx) => { fx.stress(s, -12); fx.happy(s, 3); return '焼き鳥屋で三時間。「お前、昔から考えすぎなんだよ」と笑われて、少し楽になった。'; } },
        { id: 'fix', name: '店の改装を格安で頼む', cost: 20, cooldown: 12, desc: 'いちばん大きい事業の品質＋5', req: s => s.businesses.some(b => b.model === 'flow' || b.model === 'stock'), effect: (s, fx) => { const b = best(s, x => x.model === 'flow' || x.model === 'stock'); b.quality = cl(b.quality + 5); return `「${b.name}」の内装を、材料費だけで直してくれた。`; } },
      ],
    },
    {
      id: 'banker', name: '大河内 誠', title: '灯浦信用金庫 本店営業部長', icon: '銀', color: '#2b6cb0', party: 'industry',
      desc: '数字にしか興味がないように見えて、実は人を見て貸す昔気質の銀行員。',
      asks: [
        { id: 'credit', name: '融資枠を広げてもらう', cost: 25, cooldown: 12, desc: '1年間、銀行の融資上限が1.6倍・金利が下がる', effect: (s, fx) => { s.bonus.creditUntil = s.turn + 12; return '「あなたの会社なら、本部を説得してみせますよ」。融資枠が大きく広がった。'; } },
        { id: 'advice', name: '資金繰りの相談に乗ってもらう', cost: 10, cooldown: 6, desc: '業界内の評判＋2、短期借入の金利が半年下がる', effect: (s, fx) => { fx.rep(s, 'industry', 2); s.bonus.shortRateUntil = s.turn + 6; return '「手元資金は売上の3か月分を目安に」。耳の痛い助言と、つなぎ融資の約束をもらった。'; } },
      ],
    },
    {
      id: 'politician', name: '早瀬 恭子', title: '灯浦市議会議員（三期目）', icon: '議', color: '#9c4221', party: 'politics',
      desc: '商店街の八百屋の娘から市議になった。町のためなら手段を選ばないと言われる。',
      asks: [
        { id: 'permit', name: '出店の許認可を急いでもらう', cost: 25, cooldown: 12, desc: '1年間、出店費が10%安い・政界の評判＋2', effect: (s, fx) => { s.bonus.permitUntil = s.turn + 12; s.bonus.permitRate = 0.1; fx.rep(s, 'politics', 2); return '書類の山が、なぜか一週間で片づいた。'; } },
        { id: 'grant', name: '補助金の話を回してもらう', cost: 35, cooldown: 24, desc: '会社の現金が増える。世間の目が高いと噂になる', effect: (s, fx) => { const amt = Math.max(3000000, Math.round(fx.big(s, 3000000, 0.15) / 10000) * 10000); fx.ccash(s, amt); if (s.attention > 45 && fx.chance(0.3)) { fx.rep(s, 'common', -5 * fx.media(s)); fx.attention(s, 6); return `${fx.fmt(amt)}の補助金が下りた。が、「議員と近すぎる」と週刊誌に書かれた。`; } return `地域活性化の補助金${fx.fmt(amt)}が下りた。`; } },
      ],
    },
    {
      id: 'journalist', name: '三上 遼', title: '灯浦新報 経済部記者', icon: '記', color: '#4a5568', party: 'elite',
      desc: '十年前、あなたの屋台を最初に記事にした記者。情に厚いが、書くべきことは書く。',
      asks: [
        { id: 'praise', name: '好意的な特集を書いてもらう', cost: 25, cooldown: 12, desc: '庶民の評判＋6、全事業の知名度＋5', effect: (s, fx) => { fx.rep(s, 'common', 6); for (const b of s.businesses) b.awareness = cl(b.awareness + 5); fx.attention(s, 3); return '「屋台から始まった男の流儀」――日曜版の一面を飾った。'; } },
        { id: 'bury', name: '悪い記事を抑えてもらう', cost: 40, cooldown: 18, desc: '隠した不祥事の火種が消え、世間の目が下がる', req: s => (s.flags.scandalUntil || 0) > s.turn || s.attention > 30, reqText: '不祥事の火種か、世間の目30以上', effect: (s, fx) => { s.flags.scandalUntil = 0; fx.attention(s, -12); if (fx.chance(0.15)) { fx.rep(s, 'elite', -4); return '記事は止まった。ただ、三上の目は以前より冷たかった。'; } return '「今回だけですよ」。その記事が出ることはなかった。'; } },
      ],
    },
    {
      id: 'landlord', name: '権藤 源三', title: 'みどり野の大地主', icon: '地', color: '#8a6d3b', party: 'common',
      desc: '駅前にも土地を持つ、灯浦いちばんの地主。気に入った相手にしか貸さない。',
      asks: [
        { id: 'lot', name: 'いい物件を紹介してもらう', cost: 20, cooldown: 6, desc: '次の出店1回が30%安くなる', effect: (s, fx) => { s.bonus.nextSiteDiscount = 0.3; return '「あそこの角地、あんたに使ってほしいんだよ」。次の出店が三割安くなる。'; } },
        { id: 'rent', name: '家賃の値下げを頼む', cost: 30, cooldown: 24, desc: '1年間、全店の家賃が15%下がる', effect: (s, fx) => { s.bonus.rentCutUntil = s.turn + 12; return '「まあ、あんたのとこならな」。一年間、家賃が下がった。'; } },
      ],
    },
    {
      id: 'elder', name: '西園寺 剛', title: '灯浦商工会議所 会頭', icon: '会', color: '#553c9a', party: 'industry',
      desc: '灯浦の財界を半世紀仕切ってきた老人。若い経営者を値踏みするのが趣味。',
      asks: [
        { id: 'partner', name: '共同経営の相手を紹介してもらう', cost: 25, cooldown: 24, desc: '業界内の評判が足りなくても共同経営で新しい業界に入れる（1回）', effect: (s, fx) => { s.flags.jointPass = true; return '「あの男なら組んでもいい」。新しい業界の顔役を紹介してもらえた。'; } },
        { id: 'word', name: '業界で口添えしてもらう', cost: 20, cooldown: 12, desc: '業界内の評判＋8', effect: (s, fx) => { fx.rep(s, 'industry', 8); return '会頭の一言で、取引先の態度が変わった。'; } },
      ],
    },
    {
      id: 'headhunter', name: '九条 さやか', title: 'ヘッドハンター', icon: '材', color: '#b83280', party: 'elite',
      desc: '灯浦の優秀な人材の居場所を、ほぼ全員知っているという。',
      asks: [
        { id: 'talent', name: '優秀な人材を紹介してもらう', cost: 20, cooldown: 6, desc: '採用市場に能力の高い候補が1人加わる', effect: (s, fx) => { NA.s2.addCandidate(s, 75); return '「この人、いま転職を考えてるの」。採用市場に飛び抜けた候補が加わった。'; } },
        { id: 'poach', name: '競合の店長を引き抜く', cost: 35, cooldown: 18, desc: '採用市場に経験豊富な候補が加わり、競合の店が1つ閉まる', effect: (s, fx) => { NA.s2.addCandidate(s, 68); NA.s2.closeRival(s); fx.rep(s, 'industry', -3); return '競合チェーンの名物店長が、あなたの面接を受けに来る。向こうの店はひとつ閉まった。'; } },
      ],
    },
    {
      id: 'investor', name: '鷹野 隼人', title: 'エンジェル投資家', icon: '投', color: '#2c7a7b', party: 'elite',
      desc: 'IT長者。相場と景気の匂いを嗅ぎ分ける。',
      asks: [
        { id: 'outlook', name: '景気の見通しを聞く', cost: 10, cooldown: 6, desc: '景気がいつごろ変わりそうかわかる', effect: (s, fx) => { const E = s.economy; const m = Math.max(1, E.nextSwitch - s.turn); const dir = E.trend > 0 ? '下り坂' : '上り坂'; return `「たぶん${m <= 6 ? '半年以内' : m <= 18 ? '1〜2年のうち' : 'しばらく先'}に${dir}に変わる。準備しておくといい」`; } },
        { id: 'fund', name: '出資してもらう', cost: 35, cooldown: 36, desc: '会社の現金が大きく増えるが、業界内の評判は少し下がる（口を出される）', effect: (s, fx) => { const amt = Math.max(2e7, Math.round(NA.engine.companyValue(s) * 0.12 / 1e6) * 1e6); fx.ccash(s, amt); fx.rep(s, 'industry', -2); return `${fx.fmt(amt)}の出資を受けた。「経営には口を出さない」と言いつつ、月に一度は電話が来る。`; } },
      ],
    },
    {
      id: 'actress', name: '白石 茜', title: '女優', icon: '優', color: '#d53f8c', party: 'elite',
      desc: '灯浦出身の人気女優。地元の店をSNSで紹介するのが好き。',
      asks: [
        { id: 'visit', name: '店に来てもらう', cost: 25, cooldown: 9, desc: 'いちばん大きい店舗系の事業の知名度＋15', req: s => s.businesses.some(b => b.model === 'flow' || b.model === 'rooms' || b.model === 'stock'), effect: (s, fx) => { const b = best(s, x => x.model === 'flow' || x.model === 'rooms' || x.model === 'stock'); b.awareness = cl(b.awareness + 15); fx.attention(s, 3); return `白石茜が「${b.name}」で撮った一枚が、百万いいねを集めた。`; } },
        { id: 'ambassador', name: 'グループの顔になってもらう', cost: 45, cooldown: 36, desc: '全事業の知名度＋10、庶民と富裕層の評判＋4。毎月少し費用', effect: (s, fx) => { for (const b of s.businesses) b.awareness = cl(b.awareness + 10); fx.rep(s, 'common', 4); fx.rep(s, 'elite', 4); fx.ccash(s, -Math.max(5e6, fx.big(s, 5e6, 0.05))); return 'テレビCMに白石茜が出た。「あの会社、ちゃんとしてるね」と言われるようになった。'; } },
      ],
    },
    {
      id: 'professor', name: '森下 哲', title: '灯浦大学 経営学部教授', icon: '教', color: '#38a169', party: 'elite',
      desc: '地域経済の研究者。あなたの会社を教材にしたいと言っている。',
      asks: [
        { id: 'study', name: '経営を分析してもらう', cost: 15, cooldown: 6, desc: '商才＋2、いちばん利益の低い事業の品質＋4', effect: (s, fx) => { fx.stat(s, 'business', 2); const b = s.businesses.slice().sort((a, c) => (a.last ? a.last.profit : 0) - (c.last ? c.last.profit : 0))[0]; if (b) b.quality = cl(b.quality + 4); return `ゼミの学生たちが三か月かけて報告書をまとめてくれた。「${b ? b.name : ''}」の弱点がよくわかった。`; } },
        { id: 'grad', name: '優秀な卒業生を紹介してもらう', cost: 20, cooldown: 12, desc: '採用市場に若くて倫理の高い候補が加わる', effect: (s, fx) => { NA.s2.addCandidate(s, 62, { ethics: 85, age: 23 }); return '「真面目すぎるくらいの子です」。若い候補が面接に来る。'; } },
      ],
    },
    {
      id: 'rivalboss', name: '鬼塚 剛志', title: '麺道楽 社長', icon: '鬼', color: '#b23a3a', party: 'industry',
      desc: '灯浦の外食を牛耳るチェーンの創業者。あなたを「若造」と呼ぶ。',
      asks: [
        { id: 'truce', name: '出店競争の手打ちを持ちかける', cost: 35, cooldown: 24, desc: '1年間、競合チェーンが新しく店を出しにくくなる', effect: (s, fx) => { s.bonus.truceUntil = s.turn + 12; return '料亭の奥座敷で杯を交わした。「一年だけだぞ、若造」'; } },
        { id: 'intel', name: '業界の噂を聞き出す', cost: 15, cooldown: 6, desc: '目利き＋1、業界内の評判＋2', effect: (s, fx) => { fx.stat(s, 'eye', 1); fx.rep(s, 'industry', 2); return '酒が入ると鬼塚は饒舌になる。どこが儲かっていて、どこが危ないか、ずいぶん聞けた。'; } },
      ],
    },
  ];

  // 出会い方：party=パーティーの客層、donate=寄付先、event=出来事
  NA.CONTACT_SOURCES = {
    party: { common: ['friend', 'landlord'], elite: ['actress', 'journalist', 'investor', 'headhunter'], industry: ['elder', 'banker', 'rivalboss'], politics: ['politician'] },
    donate: { alma: 'professor', museum: 'actress', shotengai: 'landlord', politics: 'politician', sports: 'rivalboss', kodomo: 'journalist', nature: 'investor' },
  };

  NA.NETWORK = {
    GIFT: [[100000, 6, 'お菓子の詰め合わせ'], [1000000, 12, '老舗の器'], [10000000, 22, '名画の複製と招待旅行']],
    FAVOR_DRIFT: 0.03,    // 毎月、好感度が50に向かって戻る割合
    OVERUSE: 0.2,         // 同じ人に頼むたびに次の頼みが重くなる
  };
})();
