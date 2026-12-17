// ============================================================
// イベントの定義
//  cat: 事業 / 社会 / 人生 / メディア
//  major: true だと「自動で月送り」が止まる
//  cond(s): 起きる条件 / weight(s): 起きやすさ / cooldown: 同じイベントが再び起きるまでの月数
//  setup(s): 対象を決める（{biz} など）。null を返すと不発
//  autoPick: 「自動で月送り」中に小さな出来事を自動で選ぶときの選択肢（省略時は最初の選べるもの）
//  text(s, c): 本文 / choices: [{label, hint, req(s,c), effect(s,c,fx) → 結果の文}]
// ============================================================
NA.EVENTS = [
  // ---------------- 事業 ----------------
  {
    id: 'claim', cat: '事業', title: '名物クレーマー来襲', cooldown: 10, weight: 3,
    cond: s => s.businesses.some(b => ['flow', 'stock', 'rooms'].includes(b.model)),
    setup: (s, fx) => ({ biz: fx.randomBiz(s, b => ['flow', 'stock', 'rooms'].includes(b.model)) }),
    text: (s, c) => `「${c.biz.name}」に、近所で有名な“ご意見番”の老人が現れた。「この店は客をなめとるのか」と30分。ほかの客が困った顔をしている。`,
    choices: [
      { label: '自分が出て頭を下げる', hint: '庶民の評判＋', effect: (s, c, fx) => { fx.rep(s, 'common', 2); fx.stress(s, 3); return '老人は最後に「まあ、味は悪くない」と言って帰った。後日、常連になった。'; } },
      { label: '毅然と退店をお願いする', hint: '士気＋／運しだい', effect: (s, c, fx) => { c.biz.morale = fx.clamp(c.biz.morale + 6, 0, 100); if (fx.chance(0.35)) { fx.rep(s, 'common', -3 * fx.media(s)); return '従業員は胸をなでおろした。だが老人は商店街中に悪口を言いふらしている。'; } return '従業員から拍手が起きた。店の空気が引き締まった。'; } },
      { label: '神対応で商品券を渡す', hint: '費用5万円・評判＋', effect: (s, c, fx) => { fx.ccash(s, -50000); fx.rep(s, 'common', 3); c.biz.awareness = fx.clamp(c.biz.awareness + 2, 0, 100); return '「あの店はちゃんとしてる」と口コミが回った。'; } },
    ],
  },
  {
    id: 'poisoning', cat: '事業', title: '食中毒の疑い', major: true, cooldown: 30, weight: 1.2,
    cond: s => s.businesses.some(b => b.industry === 'ramen' || b.industry === 'hotel'),
    setup: (s, fx) => ({ biz: fx.randomBiz(s, b => b.industry === 'ramen' || b.industry === 'hotel') }),
    text: (s, c) => `「${c.biz.name}」で食事をした客3人が腹痛を訴えている。保健所が話を聞きたいと言ってきた。原因はまだわからない。`,
    choices: [
      { label: '自主的に1か月休業して徹底調査', hint: '今月の売上大幅減・評判を守る', effect: (s, c, fx) => { c.biz.closedThisMonth = 0.25; fx.rep(s, 'common', 2); fx.rep(s, 'politics', 2); c.biz.quality = fx.clamp(c.biz.quality + 4, 0, 100); return '原因は仕入れ先の食材だった。誠実な対応が報じられ、再開初日には行列ができた。'; } },
      { label: '保健所の検査だけ受けて営業を続ける', hint: '運しだい', effect: (s, c, fx) => { if (fx.chance(0.55)) return '検査結果は「異常なし」。客の体調不良は別の原因だった。胸をなでおろす。'; fx.rep(s, 'common', -10 * fx.media(s)); c.biz.awareness = fx.clamp(c.biz.awareness - 10, 0, 100); fx.attention(s, 10); return '2日後、同じ症状の客がさらに出た。「営業を続けた悪質店」と報道されてしまった。'; } },
      { label: 'なかったことにする', hint: 'ずるい選択', effect: (s, c, fx) => { s.flags.scandalUntil = s.turn + 24; if (fx.chance(0.5)) { fx.rep(s, 'common', -18 * fx.media(s)); fx.rep(s, 'politics', -8); fx.attention(s, 20); return '元従業員の告発で隠蔽が明るみに出た。ワイドショーで連日取り上げられている。'; } return '騒ぎはいつの間にか収まった。だが、知っている従業員の目は冷ややかだ。'; } },
    ],
  },
  {
    id: 'hit', autoPick: 1, cat: '事業', title: 'SNSで大バズり', cooldown: 14, weight: 2,
    cond: s => s.businesses.some(b => b.model === 'flow' && b.quality >= 55),
    setup: (s, fx) => ({ biz: fx.randomBiz(s, b => b.model === 'flow' && b.quality >= 55) }),
    text: (s, c) => `人気の動画投稿者が「${c.biz.name}」を紹介した。再生回数は一晩で80万回。翌朝、店の前に見知らぬ若者が並んでいる。`,
    choices: [
      { label: 'この波に乗って広告も打つ', hint: '費用・知名度大幅アップ', effect: (s, c, fx) => { const cost = fx.big(s, 300000, 0.05); fx.ccash(s, -cost); c.biz.awareness = fx.clamp(c.biz.awareness + 20, 0, 100); return `広告費${fx.fmt(cost)}を投じた。「あの店」は一気に町の名物になった。`; } },
      { label: '行列をさばく体制を整える', hint: '士気と品質を守る', effect: (s, c, fx) => { c.biz.awareness = fx.clamp(c.biz.awareness + 10, 0, 100); c.biz.morale = fx.clamp(c.biz.morale + 5, 0, 100); return 'ブームが去っても、残った客はちゃんと常連になった。'; } },
    ],
  },
  {
    id: 'rival', autoPick: 1, cat: '事業', title: '競合の出店', major: true, cooldown: 18, weight: 2,
    cond: s => s.businesses.some(b => NA.CITY.RIVALS.some(r => r.industry === b.industry && b.model !== 'rooms' && b.model !== 'rent')),
    setup: (s, fx) => {
      const biz = fx.randomBiz(s, b => NA.CITY.RIVALS.some(r => r.industry === b.industry && b.model !== 'rooms' && b.model !== 'rent'));
      const chains = NA.CITY.RIVALS.filter(r => r.industry === biz.industry);
      const ch = fx.pick(chains);
      return { biz, chain: ch.id, rival: `チェーン店「${ch.name}」` };
    },
    text: (s, c) => `「${c.biz.name}」のすぐ近くに、${c.rival}が出店してくる。開店記念で半額セールをやるらしい。`,
    choices: [
      { label: '真っ向から値下げで迎え撃つ', hint: '価格帯を「低」に', effect: (s, c, fx) => { c.biz.price = 'low'; c.biz.rivalPressure = 3; return '価格帯を下げた。消耗戦が始まる。'; } },
      { label: '品質で勝負する（緊急投資）', hint: '費用・品質＋', effect: (s, c, fx) => { const cost = fx.big(s, 400000, 0.04) ; fx.ccash(s, -cost); c.biz.quality = fx.clamp(c.biz.quality + 8, 0, 100); c.biz.rivalPressure = 4; return `${fx.fmt(cost)}をかけて品質を磨いた。「やっぱりこっちがうまい」と言わせてみせる。`; } },
      { label: '静観する', hint: 'しばらく客が減る', effect: (s, c, fx) => { c.biz.rivalPressure = 8; return 'しばらくは客を取られそうだ。'; } },
    ],
  },
  {
    id: 'supplier', cat: '事業', title: '仕入れ先の倒産', cooldown: 24, weight: 1.2,
    cond: s => s.businesses.some(b => b.model === 'flow' || b.model === 'rooms'),
    setup: (s, fx) => ({ biz: fx.randomBiz(s, b => b.model === 'flow' || b.model === 'rooms') }),
    text: (s, c) => `「${c.biz.name}」の主な仕入れ先が、突然店を閉めた。社長は夜逃げしたらしい。明日の仕入れのあてがない。`,
    choices: [
      { label: '割高でもすぐ別の業者と契約', hint: '3か月原価アップ', effect: (s, c, fx) => { c.biz.cogsMod = 0.05; c.biz.cogsModUntil = s.turn + 3; return '割高だが、品切れは避けられた。'; } },
      { label: '業界の知り合いに頭を下げる', hint: '業界内の評判が高いと有利', req: s => s.rep.industry >= 10, reqText: '業界内の評判+10以上', effect: (s, c, fx) => { fx.rep(s, 'industry', -1); return '「困ったときはお互いさま」と、いい業者を紹介してもらえた。'; } },
      { label: 'しばらく品質を落としてしのぐ', hint: '品質ダウン', effect: (s, c, fx) => { c.biz.quality = fx.clamp(c.biz.quality - 8, 0, 100); return 'メニューの一部を休止した。常連の何人かは首をかしげている。'; } },
    ],
  },
  {
    id: 'vintage', autoPick: 1, cat: '事業', title: '倉庫の奥の掘り出し物', cooldown: 12, weight: 2,
    cond: s => !!fxBiz(s, 'furugi'),
    setup: (s, fx) => ({ biz: fxBiz(s, 'furugi') }),
    text: (s, c) => `問屋の倉庫の奥で、埃をかぶった段ボールを見つけた。中には70年代のワークジャケットがぎっしり。店主は「全部で30万でいいよ」と言う。`,
    choices: [
      { label: '目を凝らして買う', hint: '目利きしだい', effect: (s, c, fx) => { fx.ccash(s, -300000); const eye = s.player.stats.eye; if (fx.chance(0.25 + eye / 130)) { const gain = 300000 * (3 + Math.floor(eye / 20)); fx.ccash(s, gain); c.biz.quality = fx.clamp(c.biz.quality + 6, 0, 100); fx.stat(s, 'eye', 1); return `本物だった！ コレクターに売れて${fx.fmt(gain)}になった。店の格も上がった。`; } return 'よく見ると半分は虫食いだった。勉強代と思うしかない。'; } },
      { label: '見送る', hint: '', effect: () => '「またおいで」と店主は笑った。' },
    ],
  },
  {
    id: 'exam', cat: '事業', title: '合格実績が出た', cooldown: 12, weight: 3,
    cond: s => { const b = fxBiz(s, 'juku'); return b && b.quality >= 50 && (s.month === 3 || s.month === 2); },
    setup: (s, fx) => ({ biz: fxBiz(s, 'juku') }),
    text: (s, c) => `「${c.biz.name}」の生徒が、難関の灯浦第一高校に何人も合格した。保護者からお礼の菓子折りが届いている。`,
    choices: [
      { label: '合格実績を大きく宣伝する', hint: '知名度大アップ・費用', effect: (s, c, fx) => { const cost = fx.big(s, 200000, 0.03); fx.ccash(s, -cost); c.biz.awareness = fx.clamp(c.biz.awareness + 15, 0, 100); return '駅前に合格速報の看板を出した。春の問い合わせが殺到している。'; } },
      { label: '講師たちに特別ボーナスを出す', hint: '士気＋・品質＋', effect: (s, c, fx) => { const cost = c.biz.sites.length * 200000; fx.ccash(s, -cost); c.biz.morale = fx.clamp(c.biz.morale + 12, 0, 100); c.biz.quality = fx.clamp(c.biz.quality + 3, 0, 100); fx.rep(s, 'industry', 2); return '講師たちは目を潤ませていた。来年はもっといい結果を出すと誓ってくれた。'; } },
    ],
  },
  {
    id: 'teacher_scandal', cat: '事業', title: '講師の不祥事', major: true, cooldown: 30, weight: 1,
    cond: s => !!fxBiz(s, 'juku'),
    setup: (s, fx) => ({ biz: fxBiz(s, 'juku') }),
    text: (s, c) => `「${c.biz.name}」の講師が、生徒の個人情報を持ち出して別の塾に売っていたことがわかった。保護者説明会を開くべきだ。`,
    choices: [
      { label: '説明会を開いて全面的に謝罪', hint: '評判の傷を小さく', effect: (s, c, fx) => { fx.rep(s, 'common', -3); fx.stress(s, 8); return '夜遅くまで頭を下げ続けた。退塾は最小限で済んだ。'; } },
      { label: '講師個人の問題として処理', hint: '運しだい', effect: (s, c, fx) => { if (fx.chance(0.5)) { fx.rep(s, 'common', -10 * fx.media(s)); c.biz.students = Math.floor((c.biz.students || 0) * 0.8); return '「塾の責任逃れ」と保護者が怒り、生徒の2割が辞めた。'; } return '大きな騒ぎにはならなかった。'; } },
    ],
  },
  {
    id: 'tenant_run', autoPick: 1, cat: '事業', title: 'テナントの夜逃げ', cooldown: 20, weight: 1.5,
    cond: s => !!fxBiz(s, 'realestate'),
    setup: (s, fx) => ({ biz: fxBiz(s, 'realestate') }),
    text: (s, c) => `「${c.biz.name}」のビルの3階に入っていた英会話教室が、家賃を半年ためたまま夜逃げした。部屋には机と椅子だけが残っている。`,
    choices: [
      { label: '弁護士を立てて回収を試みる', hint: '費用・運しだい', effect: (s, c, fx) => { fx.ccash(s, -500000); if (fx.chance(0.5)) { fx.ccash(s, 3000000); return '経営者の居場所がわかり、300万円を回収できた。'; } return '相手は資産がなく、回収できなかった。'; } },
      { label: '内装をそのまま使える物件として募集', hint: '品質＋', effect: (s, c, fx) => { c.biz.quality = fx.clamp(c.biz.quality + 3, 0, 100); return '「居抜きで安く始められる」と、すぐ次の借り手が決まった。'; } },
    ],
  },
  {
    id: 'celebrity_stay', autoPick: 0, cat: '事業', title: '大物俳優がお忍びで', cooldown: 18, weight: 1.6,
    cond: s => !!fxBiz(s, 'hotel'),
    setup: (s, fx) => ({ biz: fxBiz(s, 'hotel') }),
    text: (s, c) => `「${c.biz.name}」に、国民的俳優の朝霧 透がお忍びで泊まっている。従業員がそわそわしている。`,
    choices: [
      { label: '何も言わず、完璧にもてなす', hint: '富裕層の評判＋', effect: (s, c, fx) => { fx.rep(s, 'elite', 5); return '帰り際、彼は「また来ます」と小さく言った。その言葉どおり、仲間を連れて戻ってきた。'; } },
      { label: 'こっそりマスコミに流す', hint: '知名度＋・信用－', effect: (s, c, fx) => { c.biz.awareness = fx.clamp(c.biz.awareness + 15, 0, 100); fx.rep(s, 'elite', -8); fx.attention(s, 6); return '翌週の週刊誌に載った。予約は増えたが、上客の何人かは二度と来なかった。'; } },
    ],
  },
  {
    id: 'wage_demand', autoPick: 1, cat: '事業', title: '従業員の賃上げ要求', major: true, cooldown: 12, weight: 2,
    cond: s => s.businesses.some(b => b.morale < 45),
    setup: (s, fx) => ({ biz: fxPickMin(s, b => b.morale) }),
    text: (s, c) => `「${c.biz.name}」の従業員が連名で手紙を出してきた。「このままでは生活できません。給料を上げてください」。士気は${Math.round(c.biz.morale)}まで下がっている。`,
    choices: [
      { label: '給与水準を「高」に上げる', hint: '人件費アップ・士気大幅＋', effect: (s, c, fx) => { c.biz.wage = 'high'; c.biz.morale = fx.clamp(c.biz.morale + 15, 0, 100); fx.rep(s, 'industry', 3); return '従業員の顔が明るくなった。「この会社で頑張ります」'; } },
      { label: '一時金でしのぐ', hint: '費用・士気＋', effect: (s, c, fx) => { const cost = c.biz.sites.length * 150000; fx.ccash(s, -cost); c.biz.morale = fx.clamp(c.biz.morale + 8, 0, 100); return `一時金${fx.fmt(cost)}を支給した。ひとまず落ち着いた。`; } },
      { label: '突っぱねる', hint: '退職者が出るかも', effect: (s, c, fx) => { c.biz.morale = fx.clamp(c.biz.morale - 10, 0, 100); fx.rep(s, 'industry', -4); if (fx.chance(0.4)) { c.biz.quality = fx.clamp(c.biz.quality - 8, 0, 100); return '主力の従業員が辞めていった。現場が回らない。'; } return '不満はくすぶったままだ。'; } },
    ],
  },
  {
    id: 'baito', cat: 'メディア', title: 'アルバイトの悪ふざけ動画', major: true, cooldown: 30, weight: 1,
    cond: s => s.businesses.some(b => b.model === 'flow' && b.sites.length >= 2),
    setup: (s, fx) => ({ biz: fx.randomBiz(s, b => b.model === 'flow' && b.sites.length >= 2) }),
    text: (s, c) => `「${c.biz.name}」のアルバイトが、厨房でふざけた動画をSNSに上げた。拡散が止まらない。`,
    choices: [
      { label: '即日謝罪、全店で研修', hint: '費用・傷を最小に', effect: (s, c, fx) => { fx.ccash(s, -c.biz.sites.length * 80000); fx.rep(s, 'common', -2); c.biz.quality = fx.clamp(c.biz.quality + 2, 0, 100); return '素早い謝罪が評価され、騒ぎは3日で収まった。'; } },
      { label: 'アルバイトを訴えると発表', hint: '賛否が割れる', effect: (s, c, fx) => { if (fx.chance(0.5)) { fx.rep(s, 'common', 2); return '「毅然とした対応」と支持する声が多かった。'; } fx.rep(s, 'common', -6 * fx.media(s)); fx.rep(s, 'industry', -2); return '「若者を見せしめにするのか」と、逆に炎上した。'; } },
      { label: '嵐が過ぎるのを待つ', hint: '知名度ダウン', effect: (s, c, fx) => { fx.rep(s, 'common', -5 * fx.media(s)); c.biz.awareness = fx.clamp(c.biz.awareness - 6, 0, 100); return '騒ぎは2週間続いた。客足が戻るには時間がかかりそうだ。'; } },
    ],
  },
  {
    id: 'bank_sales', autoPick: 1, cat: '事業', title: '銀行の融資営業', cooldown: 18, weight: 2,
    cond: s => s.businesses.length > 0 && s.history.length > 6 && fxLastProfit(s) > 0,
    setup: (s, fx) => ({ amount: Math.max(5000000, Math.round(fxLastProfit(s) * 24 / 1e6) * 1e6) }),
    text: (s, c) => `灯浦信用金庫の支店長が菓子折りを持って現れた。「御社なら${NA.fx.fmt(c.amount)}までご融資できます。金利は月0.6%で」`,
    choices: [
      { label: '借りる', hint: '会社の現金＋（毎月利息）', effect: (s, c, fx) => { s.loans.push({ kind: 'bank', amount: c.amount, rate: NA.CONFIG.BANK_LOAN_RATE, months: 60, left: 60 }); fx.ccash(s, c.amount); return `${fx.fmt(c.amount)}を借りた。5年で返していく。`; } },
      { label: '今は結構です', hint: '', effect: () => '支店長は「いつでもどうぞ」と名刺を置いていった。' },
    ],
  },

  // ---------------- 社会 ----------------
  {
    id: 'disaster', cat: '社会', title: '大型台風が灯浦を直撃', major: true, cooldown: 60, weight: 0.7,
    cond: s => s.turn > 12,
    setup: () => ({}),
    text: () => '記録的な大型台風が灯浦市を直撃した。川沿いの地区で浸水が相次ぎ、避難所には人があふれている。【寄付の画面で「災害支援」ができるようになった。早いほど効果が大きい】',
    choices: [
      { label: '店を開けて炊き出しをする', hint: '費用・庶民の評判＋', req: s => s.businesses.some(b => b.industry === 'ramen' || b.industry === 'hotel'), reqText: '飲食かホテルの事業が必要', effect: (s, c, fx) => { s.disaster = { turn: s.turn, donated: true }; fx.ccash(s, -fx.big(s, 300000, 0.03)); fx.rep(s, 'common', 8); fx.chron(s, '台風の夜、店を開けて炊き出しをした'); return '湯気の立つ器を受け取ったおばあさんが、手を合わせて泣いた。'; } },
      { label: '従業員の安全確保を優先する', hint: '士気＋', effect: (s, c, fx) => { s.disaster = { turn: s.turn, donated: false }; for (const b of s.businesses) b.morale = fx.clamp(b.morale + 4, 0, 100); return '全員の無事を確認した。被災した従業員には見舞金を出した。'; } },
    ],
    after: (s) => { s.disaster = s.disaster || { turn: s.turn, donated: false }; s.disaster.turn = s.turn; s.disaster.active = true; },
  },
  {
    id: 'minwage', cat: '社会', title: '最低賃金の引き上げ', cooldown: 48, weight: 1,
    cond: s => s.turn > 24,
    setup: () => ({}),
    text: () => '国会で最低賃金の大幅な引き上げが決まった。来月から全事業の人件費が上がる。',
    choices: [
      { label: 'やむを得ない。受け入れる', hint: '人件費 +4%（ずっと）', effect: (s, c, fx) => { s.bonus.wageInflation = (s.bonus.wageInflation || 1) * 1.04; return '帳簿を見てため息が出た。だが、働く人の暮らしが少し良くなる。'; } },
      { label: '業界団体で反対の声を上げる', hint: '政界の評判で結果が変わる', effect: (s, c, fx) => { s.bonus.wageInflation = (s.bonus.wageInflation || 1) * 1.04; fx.rep(s, 'common', -4); fx.rep(s, 'industry', 3); return '声は届かなかった。「従業員を大事にしない社長」という評判だけが残った。'; } },
    ],
  },
  {
    id: 'election', cat: '社会', title: '灯浦市長選挙', major: true, cooldown: 48, weight: 1.2,
    cond: s => s.turn > 18,
    setup: () => ({}),
    text: () => '市長選挙が近い。現職の古賀 正道（再開発推進・規制緩和）と、新人の水野 灯（商店街再生・子育て支援）の一騎打ち。両陣営から応援を頼まれた。',
    choices: [
      { label: '現職・古賀を応援する', hint: '勝てば政界の評判大', effect: (s, c, fx) => { if (fx.chance(0.6)) { fx.rep(s, 'politics', 12); s.bonus.permitUntil = s.turn + 36; return '古賀が再選した。市役所の窓口が驚くほど親切になった。'; } fx.rep(s, 'politics', -6); return '古賀が落選した。新市長の側近はあなたの名前を覚えているようだ。'; } },
      { label: '新人・水野を応援する', hint: '勝てば庶民と政界の評判', effect: (s, c, fx) => { if (fx.chance(0.4)) { fx.rep(s, 'politics', 10); fx.rep(s, 'common', 6); return '大番狂わせ！ 水野が当選した。商店街は祝杯ムードだ。'; } fx.rep(s, 'politics', -5); fx.rep(s, 'common', 2); return '水野は善戦したが届かなかった。'; } },
      { label: 'どちらにもつかない', hint: '', effect: (s, c, fx) => { fx.rep(s, 'politics', -1); return '商売人は政治に深入りしない。それも一つの見識だ。'; } },
    ],
  },
  {
    id: 'redevelop', cat: '社会', title: '駅前の再開発計画', cooldown: 60, weight: 1,
    cond: s => s.turn > 30,
    setup: () => ({}),
    text: () => '灯浦駅前の再開発計画が発表された。完成すれば人の流れが大きく変わる。地上げ屋が古い店を買い叩いて回っている。',
    choices: [
      { label: '計画に乗って駅前に投資する', hint: '駅前の客が2年間増える', effect: (s, c, fx) => { s.bonus.stationBoostUntil = s.turn + 24; fx.rep(s, 'politics', 2); return '駅前は工事のクレーンで埋まった。2年後には人の流れが倍になるらしい。'; } },
      { label: '立ち退かされる商店主の側に立つ', hint: '庶民の評判＋・政界－', effect: (s, c, fx) => { fx.rep(s, 'common', 7); fx.rep(s, 'politics', -5); return '商店主たちの集会で、あなたの名前が何度も呼ばれた。'; } },
    ],
  },
  {
    id: 'subsidy', cat: '社会', title: '補助金の公募', cooldown: 24, weight: 1.5,
    cond: s => s.businesses.length > 0 && s.turn > 12,
    setup: (s, fx) => ({ amount: fx.big(s, 2000000, 0.08) }),
    text: (s, c) => `市が「地域産業育成補助金」の公募を始めた。最大${NA.fx.fmt(c.amount)}。審査には市役所とのつながりがものを言う。`,
    choices: [
      { label: '書類を丁寧に作って応募', hint: '政界の評判しだい', effect: (s, c, fx) => { const p = 0.3 + s.rep.politics / 150; fx.stress(s, 3); if (fx.chance(p)) { fx.ccash(s, c.amount); return `採択された！ ${fx.fmt(c.amount)}が振り込まれた。`; } return '不採択だった。採択された会社の社長は、市議の親戚らしい。'; } },
      { label: '忙しいので見送る', hint: '', effect: () => '書類の山を見なかったことにした。' },
    ],
  },
  {
    id: 'econ_news', cat: '社会', title: '景気の風向き', cooldown: 0, weight: 0, // 景気が切り替わったときに engine が直接起こす
    cond: () => false,
    setup: () => ({}),
    text: (s) => s.economy.trend > 0 ? '新聞の一面に「景気回復、本格化へ」の見出し。高級店に客が戻り始めている。' : '新聞の一面に「景気後退局面入り」の見出し。財布のひもが固くなりそうだ。高級路線の事業は要注意。',
    choices: [
      { label: 'わかった', hint: '', effect: () => '景気の波は誰にも止められない。乗りこなすだけだ。' },
    ],
  },

  // ---------------- 人生 ----------------
  {
    id: 'reunion', cat: '人生', title: '同窓会のお知らせ', cooldown: 60, weight: 1.5,
    cond: s => s.player.age >= 27,
    setup: () => ({}),
    text: (s) => `高校の同窓会の案内が届いた。${s.player.age}歳。みんな、どうしているだろう。`,
    choices: [
      { label: '出席して近況を語る', hint: '幸福度＋・出会いがあるかも', effect: (s, c, fx) => { fx.happy(s, 5); if (fx.chance(0.4)) { fx.rep(s, 'industry', 3); return '銀行に勤める旧友と再会した。「困ったら相談してくれ」と言ってくれた。'; } return '担任の先生が「お前が社長とはな」と笑った。'; } },
      { label: '豪華に二次会をおごる', hint: '費用・世間の目＋', req: s => s.personal.cash >= 500000, reqText: '個人の現金50万円以上', effect: (s, c, fx) => { fx.pcash(s, -500000); fx.happy(s, 4); fx.attention(s, 3); fx.rep(s, 'common', 2); return '「さすが社長！」の声。少し照れくさい。'; } },
      { label: '仕事を優先して欠席', hint: '', effect: (s, c, fx) => { fx.happy(s, -2); return '後で集合写真が送られてきた。少し寂しい。'; } },
    ],
  },
  {
    id: 'collapse', cat: '人生', title: '過労で倒れる', major: true, cooldown: 12, weight: 3,
    cond: s => s.player.stress >= 75,
    setup: () => ({}),
    text: () => '朝、目の前が真っ白になり、気づいたら病院のベッドの上だった。医者は「このままだと本当に死にますよ」と言った。',
    choices: [
      { label: '1か月しっかり休む', hint: '今月は視察できない', effect: (s, c, fx) => { fx.stress(s, -35); fx.health(s, -4); s.flags.restThisMonth = true; return '何もしない一か月。窓の外の季節の変わり目を、久しぶりに眺めた。'; } },
      { label: '点滴を打ってすぐ現場へ', hint: '健康を大きく削る', effect: (s, c, fx) => { fx.health(s, -12); fx.stress(s, -5); return '翌日には会議に出ていた。体の奥で、何かがきしむ音がした。'; } },
    ],
  },
  {
    id: 'checkup', cat: '人生', title: '人間ドックの結果', cooldown: 36, weight: 1.5,
    cond: s => s.player.age >= 40,
    setup: () => ({}),
    text: (s) => s.player.health < 60 ? '人間ドックの結果に「要精密検査」の文字が並んでいる。医者が渋い顔をしている。' : '人間ドックの結果が届いた。年相応だが、数値にはいくつか注意の印がある。',
    choices: [
      { label: '生活を改める（ジム・食事）', hint: '費用・健康＋', effect: (s, c, fx) => { fx.pcash(s, -300000); fx.health(s, 6); fx.stat(s, 'vitality', 1); return '酒を減らし、朝に歩くようになった。体が軽い。'; } },
      { label: '高度な先端医療を受ける', hint: '大きな費用・健康大回復', req: s => s.personal.cash >= 30000000, reqText: '個人の現金3000万円以上', effect: (s, c, fx) => { fx.pcash(s, -30000000); fx.health(s, 15); return '最先端の治療で、10年分若返ったような気がする。'; } },
      { label: '気にしない', hint: '', effect: (s, c, fx) => { fx.health(s, -3); return '「まあ、まだ大丈夫だろう」'; } },
    ],
  },
  {
    id: 'romance', cat: '人生', title: '恋の予感', cooldown: 30, weight: 1.2,
    cond: s => s.player.age < 50 && !(s.family && (s.family.spouse || s.family.partner)),
    setup: (s, fx) => ({ who: fx.pick(['花屋の店主・春川 ゆい', '税理士の秋山 律', '常連客の画家・夏目 灯', '取引先の冬木 遥']) }),
    text: (s, c) => `${c.who}と、話すたびに時間を忘れる。今度の休みに食事でもと誘われた。`,
    choices: [
      { label: '時間を作って会いに行く', hint: '幸福度＋・付き合いが始まる', effect: (s, c, fx) => { fx.happy(s, 8); fx.stress(s, -6); if (NA.s3) NA.s3.meetPartner(s, c.who.split('・').pop()); return '帰り道、ずっと口元がゆるんでいた。'; } },
      { label: '今は仕事が恋人だ', hint: '', effect: (s, c, fx) => { fx.happy(s, -3); fx.stat(s, 'business', 0.5); return '断りのメッセージを送って、帳簿に向き直った。'; } },
    ],
  },
  {
    id: 'parents', cat: '人生', title: '実家からの電話', cooldown: 36, weight: 1.3,
    cond: s => s.player.age >= 30 && s.player.age < 65,
    setup: (s, fx) => ({ amount: Math.max(500000, Math.round(s.personal.cash * 0.05 / 1e5) * 1e5) }),
    text: (s, c) => `母から電話があった。「お父さんが入院してね……。たいしたことはないんだけど」。実家の屋根も傷んでいるらしい。`,
    choices: [
      { label: '費用をすべて出し、見舞いにも行く', hint: `${''}個人の現金から・幸福度＋`, effect: (s, c, fx) => { fx.pcash(s, -c.amount); fx.happy(s, 6); return `${fx.fmt(c.amount)}を送り、週末に帰省した。父は照れくさそうに「立派になったな」と言った。`; } },
      { label: 'お金だけ送る', hint: '', effect: (s, c, fx) => { fx.pcash(s, -c.amount); fx.happy(s, 1); return '仕事が立て込んでいた。電話口の母の声が少し寂しそうだった。'; } },
    ],
  },
  {
    id: 'misjudge', cat: '人生', title: '疲れからの判断ミス', major: true, cooldown: 10, weight: 3,
    cond: s => s.player.stress >= 65 && s.businesses.length > 0,
    setup: (s, fx) => ({ biz: fx.randomBiz(s, () => true), loss: fx.big(s, 300000, 0.06) }),
    text: (s, c) => `寝不足のまま判を押した発注書が、ゼロを一つ多く書き間違えていた。「${c.biz.name}」の倉庫に在庫の山。損失は${NA.fx.fmt(c.loss)}。`,
    choices: [
      { label: '自分の責任だと認め、休みを取る', hint: 'ストレス－', effect: (s, c, fx) => { fx.ccash(s, -c.loss); fx.stress(s, -10); return '社員に頭を下げた。少しだけ肩の荷が下りた。'; } },
      { label: '部下のせいにする', hint: '士気－', effect: (s, c, fx) => { fx.ccash(s, -c.loss); c.biz.morale = fx.clamp(c.biz.morale - 15, 0, 100); fx.rep(s, 'industry', -3); return '担当者は黙って頭を下げた。その夜、彼の退職届が机に置かれていた。'; } },
    ],
  },

  // ---------------- メディア ----------------
  {
    id: 'local_tv', autoPick: 1, cat: 'メディア', title: '地元テレビの取材', cooldown: 14, weight: 2,
    cond: s => s.businesses.some(b => b.quality >= 50),
    setup: (s, fx) => ({ biz: fx.randomBiz(s, b => b.quality >= 50) }),
    text: (s, c) => `灯浦テレビの夕方の情報番組「ひうらイブニング」から、「${c.biz.name}」を取材したいと連絡が来た。`,
    choices: [
      { label: '自分が出演して熱く語る', hint: '知名度大・失言のリスク', effect: (s, c, fx) => { c.biz.awareness = fx.clamp(c.biz.awareness + 12, 0, 100); fx.attention(s, 5); if (fx.chance(0.15)) { fx.rep(s, 'common', -5); return '「うちの客は舌が肥えてないから」という冗談が切り取られて炎上した……。'; } fx.rep(s, 'common', 3); return '飾らない語り口が好評だった。翌日から客が増えた。'; } },
      { label: '店長と従業員に出てもらう', hint: '知名度＋・士気＋', effect: (s, c, fx) => { c.biz.awareness = fx.clamp(c.biz.awareness + 7, 0, 100); c.biz.morale = fx.clamp(c.biz.morale + 6, 0, 100); return '照れながらも誇らしげな従業員の顔が映った。'; } },
    ],
  },
  {
    id: 'magazine', autoPick: 1, cat: 'メディア', title: '経済誌のインタビュー', cooldown: 30, weight: 1.5,
    cond: s => fxCompanyValue(s) >= 300000000,
    setup: () => ({}),
    text: (s) => `経済誌「週刊ビジネス灯」から、「いま注目の経営者」としてインタビューの依頼が来た。表紙を飾れるかもしれない。`,
    choices: [
      { label: '表紙の撮影も受ける', hint: '世間の目＋・名誉', effect: (s, c, fx) => { fx.attention(s, 12); fx.rep(s, 'industry', 6); fx.rep(s, 'elite', 3); if (!s.honors.some(h => h.type === 'cover')) fx.honor(s, '経済誌の表紙', 'cover', '「週刊ビジネス灯」の表紙を飾った'); return '腕を組んだ写真が表紙になった。駅の売店で自分と目が合う。'; } },
      { label: '記事だけ受ける', hint: '業界内の評判＋', effect: (s, c, fx) => { fx.rep(s, 'industry', 4); return '経営哲学を語った記事は、業界内でじわじわ読まれた。'; } },
    ],
  },
  {
    id: 'scoop', cat: 'メディア', title: '週刊誌のスクープ', major: true, cooldown: 24, weight: 2,
    cond: s => s.attention >= 45,
    setup: (s, fx) => ({ topic: fx.pick(['夜の銀座での豪遊', '高級車の駐車違反', '取引先との不透明な会食', '自宅の豪華すぎる内装']) }),
    text: (s, c) => `「週刊トモシビ」が、あなたの「${c.topic}」を写真つきで報じた。世間の目が高いぶん、扱いが大きい。`,
    choices: [
      { label: '会見を開いて謝罪する', hint: '傷を小さく・ストレス＋', effect: (s, c, fx) => { fx.rep(s, 'common', -3); fx.attention(s, -8); fx.stress(s, 8); return '深々と頭を下げる映像が流れた。騒ぎは一週間で収まった。'; } },
      { label: '笑い飛ばす', hint: '運しだい', effect: (s, c, fx) => { if (fx.chance(0.4)) { fx.rep(s, 'common', 3); fx.attention(s, 5); return '「人間くさくていい」と、なぜか好感度が上がった。'; } fx.rep(s, 'common', -8 * fx.media(s)); fx.rep(s, 'elite', -4); return '「反省がない」と火に油を注いでしまった。'; } },
      { label: '出版社を訴える', hint: '政界の評判が高いと有利', effect: (s, c, fx) => { fx.pcash(s, -3000000); if (fx.chance(0.3 + s.rep.politics / 200)) { fx.rep(s, 'common', 2); return '裁判で記事の誤りが認められた。'; } fx.rep(s, 'common', -6); fx.attention(s, 8); return '「口封じか」と別の週刊誌にまで書かれた。'; } },
    ],
  },
  {
    id: 'hypocrisy', cat: 'メディア', title: '「偽善者」と炎上', major: true, cooldown: 12, weight: 0, // 寄付のときに engine が起こす
    cond: () => false,
    setup: () => ({}),
    text: (s) => `SNSで「従業員を安くこき使って、寄付で名前を売る偽善者」という投稿が拡散している。給与水準が低い事業や、隠した不祥事を指摘されている。`,
    choices: [
      { label: '全事業の給与水準を「相場」以上に上げる', hint: '人件費アップ・炎上を鎮める', effect: (s, c, fx) => { for (const b of s.businesses) if (b.wage === 'low') b.wage = 'mid'; fx.rep(s, 'common', -2); return '「言われてからやるのか」という声もあったが、騒ぎは収まった。'; } },
      { label: '反論する', hint: '運しだい', effect: (s, c, fx) => { if (fx.chance(0.3)) return '丁寧な説明が受け入れられた。'; fx.rep(s, 'common', -10 * fx.media(s)); fx.rep(s, 'elite', -4); return '反論が火に油を注いだ。'; } },
    ],
  },
  {
    id: 'political_scandal', cat: 'メディア', title: '政治献金スキャンダル', major: true, cooldown: 36, weight: 1.5,
    cond: s => (s.flags.politicalMoney || 0) >= 3,
    setup: () => ({}),
    text: () => '「灯浦の未来をつくる会」の会計に不正があり、大口献金者としてあなたの名前が報じられた。あなたは法に触れることはしていないはずだが……。',
    choices: [
      { label: '献金の経緯をすべて公開する', hint: '政界－・庶民の傷を小さく', effect: (s, c, fx) => { s.flags.politicalMoney = 0; fx.rep(s, 'politics', -10); fx.rep(s, 'common', -2); return '潔い説明は評価されたが、政界の知人たちは距離を置き始めた。'; } },
      { label: '先生に相談してもみ消してもらう', hint: '政界の評判が高いと成功しやすい', effect: (s, c, fx) => { s.flags.politicalMoney = 0; if (fx.chance(0.25 + s.rep.politics / 150)) return '翌週には別のニュースが紙面を埋めていた。'; fx.rep(s, 'common', -15 * fx.media(s)); fx.rep(s, 'politics', -8); fx.attention(s, 15); return 'もみ消しの電話まで録音されていた。最悪の展開だ。'; } },
    ],
  },
  {
    id: 'young_founder', autoPick: 1, cat: '人生', title: '若い起業家からの相談', cooldown: 20, weight: 2,
    cond: s => s.personal.homeId === 'tower' || s.personal.homeId === 'mansion' || (s.player.age >= 40 && fxCompanyValue(s) > 100000000),
    setup: (s, fx) => ({ who: fx.pick(['配達アプリを作る佐倉 迅', '昆虫食ベンチャーの日向 葵', '中古住宅の再生を手がける黒田 湊']) }),
    text: (s, c) => `${c.who}が、事業計画書を手に相談に来た。「出資していただけませんか。1000万円で、会社の2割を差し上げます」`,
    choices: [
      { label: '個人で出資する', hint: '個人の現金1000万円・当たれば大きい', req: s => s.personal.cash >= 10000000, reqText: '個人の現金1000万円以上', effect: (s, c, fx) => { fx.pcash(s, -10000000); fx.rep(s, 'industry', 4); s.angel.push({ turn: s.turn, who: c.who, resolveAt: s.turn + 36 + Math.floor(Math.random() * 36) }); return '「必ず結果で返します」。目が輝いていた。数年後が楽しみだ。'; } },
      { label: '助言だけしてあげる', hint: '業界内の評判＋', effect: (s, c, fx) => { fx.rep(s, 'industry', 2); fx.stat(s, 'charm', 0.5); return '何時間も話し込んだ。若さがまぶしい。'; } },
    ],
  },
  {
    id: 'public_praise', cat: 'メディア', title: '「町の恩人」と新聞に', cooldown: 24, weight: 1.5,
    cond: s => (s.donations.total || 0) >= 10000000 && s.rep.common >= 25,
    setup: () => ({}),
    text: () => '灯浦日報の地域面に、あなたの寄付と地域への貢献を紹介する記事が載った。',
    choices: [
      { label: '素直に喜ぶ', hint: '幸福度＋', effect: (s, c, fx) => { fx.happy(s, 4); fx.rep(s, 'common', 3); return '切り抜きを額に入れて、事務所に飾った。'; } },
    ],
  },
  {
    id: 'scholar_return', cat: '人生', title: 'あのときの子ども', cooldown: 0, weight: 0, // engine が直接起こす
    cond: () => false,
    setup: () => ({}),
    text: (s) => `見覚えのない若者が事務所を訪ねてきた。「子どものころ、子ども食堂と奨学金に助けてもらいました。あなたの会社で働かせてください」。`,
    choices: [
      { label: '喜んで迎え入れる', hint: '全事業の士気と品質＋・育てた人材', effect: (s, c, fx) => { for (const b of s.businesses) { b.morale = fx.clamp(b.morale + 6, 0, 100); b.quality = fx.clamp(b.quality + 3, 0, 100); } s.legacy.people += 1; fx.happy(s, 8); fx.chron(s, '奨学金で育った若者が入社した'); return '彼女は数年で会社に欠かせない人になった。（段階2で部下として任命できるようになる）'; } },
    ],
  },
  {
    id: 'angel_result', cat: '人生', title: '出資先からの知らせ', cooldown: 0, weight: 0, // engine が直接起こす
    cond: () => false,
    setup: () => ({}),
    text: (s, c) => c.success ? `${c.who}の会社が大手に買収された！ あなたの持ち分は${NA.fx.fmt(c.amount)}になった。` : `${c.who}の会社が、資金が尽きて畳むことになったと連絡があった。「本当にすみません」`,
    choices: [
      { label: 'そうか', hint: '', effect: (s, c, fx) => { if (c.success) { fx.pcash(s, c.amount); fx.rep(s, 'industry', 5); return '祝杯をあげた。目利きは人にも効く。'; } fx.happy(s, -2); return '「次はもっとうまくやれ」と返事を書いた。'; } },
    ],
  },
  {
    id: 'honorary', cat: '社会', title: '名誉市民の打診', major: true, cooldown: 0, weight: 3,
    cond: s => s.rep.common >= 60 && s.player.age >= 50 && (s.donations.local || 0) >= 100000000 && !s.honors.some(h => h.type === 'citizen'),
    setup: () => ({}),
    text: () => '市長から手紙が届いた。「長年の地域への貢献に対し、灯浦市名誉市民の称号をお贈りしたい」',
    choices: [
      { label: '謹んで受ける', hint: '名誉', effect: (s, c, fx) => { fx.honor(s, '灯浦市名誉市民', 'citizen', '灯浦市名誉市民に選ばれた'); fx.happy(s, 10); fx.rep(s, 'common', 5); return '市役所の講堂で、拍手に包まれた。'; } },
    ],
  },
];

// イベント定義の中で使う小さな補助（engine の fx を使う）
function fxBiz(s, ind) { return s.businesses.find(b => b.industry === ind); }
function fxPickMin(s, f) { let best = null; for (const b of s.businesses) if (!best || f(b) < f(best)) best = b; return best; }
function fxLastProfit(s) { const h = s.history[s.history.length - 1]; return h ? h.profit : 0; }
function fxCompanyValue(s) { return NA.engine ? NA.engine.companyValue(s) : 0; }

// お金のかからない、ちょっとしたニュース（毎月の空き枠を埋める）
NA.SMALL_NEWS = [
  '商店街の福引で、ポケットティッシュが当たった。',
  '近所の猫が、店の前で昼寝をするのが日課になったらしい。',
  '灯浦港に大きな客船が入った。町が少しにぎやかだ。',
  '駅前のパン屋が閉店した。町は少しずつ変わっていく。',
  '市民マラソンで、従業員の一人が完走したそうだ。',
  '梅雨入りが発表された。傘立てがいっぱいになる季節。',
  '花火大会の夜、屋上から少しだけ花火が見えた。',
  '新聞の占いによると、今月は「金運上昇・油断大敵」。',
  '地元の高校野球部が、県大会でベスト8に入った。',
  '古い友人から、子どもが生まれたと葉書が届いた。',
  '取引先の社長が、ゴルフで初めて100を切ったと自慢してきた。',
  '新しいコンビニが角にできた。夜道が少し明るくなった。',
];
