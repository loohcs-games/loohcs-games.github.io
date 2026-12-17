// ============================================================
// 段階2で増えた出来事（部下・人脈・新しい業界・世の中）
//   書き方は events.js と同じ。NA.EVENTS に足す。
// ============================================================
(function () {
  const P = (s, c) => (s.staff || []).find(p => p.id === c.pid);
  const nm = p => p ? `${p.sei} ${p.mei}` : '（もういない）';
  const pickStaff = (s, f) => { const l = (s.staff || []).filter(f); return l.length ? l[Math.floor(Math.random() * l.length)] : null; };
  const has = (s, id) => (s.contacts || []).some(c => c.cid === id);
  const def = id => NA.CONTACTS.find(c => c.id === id);
  const bizOf = (s, ind) => s.businesses.find(b => b.industry === ind);
  const cl = v => Math.max(0, Math.min(100, v));
  const leave = (s, p) => { s.staff = s.staff.filter(x => x !== p); };
  const metText = id => { const d = def(id); return `${d.title}の${d.name}が人脈カードに加わった。`; };
  const meetEvent = (id, title, cond, text, yes) => ({
    id: 'meet_' + id, autoPick: 0, cat: '人生', title, cooldown: 24, weight: 1.6,
    cond: s => !has(s, id) && cond(s), setup: () => ({}), text: () => text,
    choices: [
      { label: yes, hint: '人脈カードが増える', effect: (s) => { NA.s2.meet(s, id, true); return metText(id); } },
      { label: '今回は遠慮する', hint: '', effect: () => 'またの機会にしよう。' },
    ],
  });

  NA.EVENTS.push(
    // ---------------- 部下 ----------------
    {
      id: 'mgr_raise', autoPick: 0, cat: '事業', title: '部下の昇給の直談判', major: true, cooldown: 10, weight: 2.5,
      cond: s => (s.staff || []).some(p => p.ambition > 50 && p.loyalty < 70),
      setup: s => { const p = pickStaff(s, p => p.ambition > 50 && p.loyalty < 70); return p ? { pid: p.id } : null; },
      text: (s, c) => { const p = P(s, c); return `${nm(p)}が社長室に来た。「今の働きに見合う給料をいただきたい。月${NA.engine.fmt(Math.round(p.salary * 1.25 / 10000) * 10000)}が希望です」`; },
      choices: [
        { label: '希望どおり上げる', hint: '月給+25%・忠誠＋', effect: (s, c) => { const p = P(s, c); if (!p) return '……'; p.salary = Math.round(p.salary * 1.25 / 10000) * 10000; p.loyalty = cl(p.loyalty + 18); p.ambition = cl(p.ambition - 10); return `${nm(p)}は深く頭を下げた。目の色が違う。`; } },
        { label: '半分だけ上げると交渉する', hint: '人望しだい', effect: (s, c, fx) => { const p = P(s, c); if (!p) return '……'; p.salary = Math.round(p.salary * 1.12 / 10000) * 10000; if (fx.chance(0.35 + s.player.stats.charm / 200)) { p.loyalty = cl(p.loyalty + 8); return '「社長がそこまで言うなら」。納得してくれた。'; } p.loyalty = cl(p.loyalty - 8); return '受け入れはしたが、顔は笑っていなかった。'; } },
        { label: '断る', hint: '忠誠ダウン・辞めることも', effect: (s, c, fx) => { const p = P(s, c); if (!p) return '……'; p.loyalty = cl(p.loyalty - 18); if (p.loyalty < 30 && fx.chance(0.5)) { leave(s, p); return `翌月、${nm(p)}は辞表を置いて去った。`; } return '黙って部屋を出ていった。'; } },
      ],
    },
    {
      id: 'mgr_poached', autoPick: 0, cat: '事業', title: '部下に引き抜きの声', major: true, cooldown: 14, weight: 2,
      cond: s => (s.staff || []).some(p => p.assigned && (p.skills.manage + p.skills.product) / 2 > 55 && p.loyalty < 75),
      setup: s => { const p = pickStaff(s, p => p.assigned && (p.skills.manage + p.skills.product) / 2 > 55 && p.loyalty < 75); return p ? { pid: p.id } : null; },
      text: (s, c) => `競合チェーンが、${nm(P(s, c))}に今の倍の給料を提示したらしい。本人は迷っている。`,
      choices: [
        { label: '給料を4割上げて引き留める', hint: '月給+40%', effect: (s, c) => { const p = P(s, c); if (!p) return '……'; p.salary = Math.round(p.salary * 1.4 / 10000) * 10000; p.loyalty = cl(p.loyalty + 22); return '「ここでやり遂げたいことがあります」。残ってくれた。'; } },
        { label: '情に訴える', hint: '人望しだい', effect: (s, c, fx) => { const p = P(s, c); if (!p) return '……'; if (fx.chance(0.25 + s.player.stats.charm / 160 + p.loyalty / 300)) { p.loyalty = cl(p.loyalty + 15); return '屋台時代の話をした。彼は笑って、向こうの話を断った。'; } leave(s, p); fx.rep(s, 'industry', -2); return `${nm(p)}は去っていった。「すみません、家族がいるので」`; } },
        { label: '気持ちよく送り出す', hint: '業界内の評判＋', effect: (s, c, fx) => { const p = P(s, c); if (p) leave(s, p); fx.rep(s, 'industry', 3); return '「いつでも戻ってこい」。送別会は賑やかだった。'; } },
      ],
    },
    {
      id: 'mgr_embezzle', cat: '事業', title: '帳簿の穴', major: true, cooldown: 12, weight: 4,
      cond: s => (s.staff || []).some(p => p.embezzled > 0),
      setup: s => { const p = pickStaff(s, p => p.embezzled > 0); return p ? { pid: p.id, amt: p.embezzled } : null; },
      text: (s, c) => `経理が青い顔でやってきた。${nm(P(s, c))}が任されている事業の帳簿に、合わせて${NA.engine.fmt(c.amt)}の使途不明金がある。`,
      choices: [
        { label: '解雇して返済を求める', hint: '半分戻る・業界内の評判＋', effect: (s, c, fx) => { const p = P(s, c); if (p) leave(s, p); fx.ccash(s, Math.round(c.amt * 0.5)); fx.rep(s, 'industry', 2); return `${NA.engine.fmt(c.amt * 0.5)}を取り戻した。社内の空気は引き締まった。`; } },
        { label: '表沙汰にせず辞めてもらう', hint: '世間には知られない', effect: (s, c) => { const p = P(s, c); if (p) leave(s, p); return '静かに荷物をまとめて去った。'; } },
        { label: '一度だけ許す', hint: '忠誠と倫理＋・また起きるかも', effect: (s, c) => { const p = P(s, c); if (!p) return '……'; p.embezzled = 0; p.loyalty = cl(p.loyalty + 25); p.skills.ethics = cl(p.skills.ethics + 12); return `${nm(p)}は泣いた。「この恩は一生かけて返します」`; } },
      ],
    },
    {
      id: 'mgr_proposal', autoPick: 1, cat: '事業', title: '部下からの出店の提案', cooldown: 10, weight: 2.5,
      cond: s => (s.staff || []).some(p => p.assigned && (p.trait === 'bold' || p.ambition > 60) && s.businesses.some(b => b.id === p.assigned && (b.model === 'flow' || b.model === 'stock'))),
      setup: s => { const p = pickStaff(s, p => p.assigned && (p.trait === 'bold' || p.ambition > 60) && s.businesses.some(b => b.id === p.assigned && (b.model === 'flow' || b.model === 'stock'))); if (!p) return null; const b = s.businesses.find(x => x.id === p.assigned); const loc = ['station', 'residential', 'downtown', 'suburb'][Math.floor(Math.random() * 4)]; return { pid: p.id, biz: b, loc, cost: NA.engine.siteOpenCost(s, b, loc) }; },
      text: (s, c) => `${nm(P(s, c))}が企画書を持ってきた。「${NA.CONFIG.LOCATIONS[c.loc].name}に『${c.biz.name}』の新しい${NA.INDUSTRIES[c.biz.industry].siteWord}を出させてください。勝算はあります」（出店費${NA.engine.fmt(c.cost)}）`,
      choices: [
        { label: '任せた。やってみろ', hint: '出店する・忠誠＋', req: (s, c) => s.company.cash >= c.cost, reqText: '会社の現金が足りること', effect: (s, c) => { const p = P(s, c); const r = NA.engine.actions.openSite(s, c.biz.id, c.loc); if (p) p.loyalty = cl(p.loyalty + 10); return r.msg; } },
        { label: '今はまだ早い', hint: '忠誠すこしダウン', effect: (s, c) => { const p = P(s, c); if (p) p.loyalty = cl(p.loyalty - 4); return '「わかりました」と言いつつ、少し肩を落とした。'; } },
      ],
    },
    {
      id: 'mgr_burnout', autoPick: 0, cat: '事業', title: '責任者が倒れそう', cooldown: 12, weight: 1.8,
      cond: s => (s.staff || []).some(p => p.assigned && NA.s2.delegCount(p) >= 3),
      setup: s => { const p = pickStaff(s, p => p.assigned && NA.s2.delegCount(p) >= 3); return p ? { pid: p.id } : null; },
      text: (s, c) => `${nm(P(s, c))}の目の下にくまができている。任せた仕事が多すぎるのかもしれない。`,
      choices: [
        { label: '一週間休ませる（費用は会社持ち）', hint: '費用・忠誠＋', effect: (s, c, fx) => { const p = P(s, c); fx.ccash(s, -300000); if (p) p.loyalty = cl(p.loyalty + 10); return '温泉から戻った彼は、見違えるほど元気だった。'; } },
        { label: 'ここが踏ん張りどころだと励ます', hint: '辞めることも', effect: (s, c, fx) => { const p = P(s, c); if (!p) return '……'; if (fx.chance(0.3)) { leave(s, p); return `${nm(p)}は限界だった。翌週、退職届が届いた。`; } p.loyalty = cl(p.loyalty - 6); return 'なんとか持ちこたえた。'; } },
      ],
    },
    {
      id: 'mgr_independence', autoPick: 1, cat: '人生', title: '独立したいという部下', major: true, cooldown: 24, weight: 1.5,
      cond: s => (s.staff || []).some(p => p.ambition > 70 && (p.skills.manage + p.skills.product) / 2 > 60),
      setup: s => { const p = pickStaff(s, p => p.ambition > 70 && (p.skills.manage + p.skills.product) / 2 > 60); return p ? { pid: p.id } : null; },
      text: (s, c) => `「自分の店を持ちたいんです」。${nm(P(s, c))}が真剣な顔で言った。あなたが22歳のときと同じ目をしている。`,
      choices: [
        { label: '役員に取り立てて引き留める', hint: '月給+50%・野心ダウン', effect: (s, c) => { const p = P(s, c); if (!p) return '……'; p.salary = Math.round(p.salary * 1.5 / 10000) * 10000; p.ambition = cl(p.ambition - 35); p.loyalty = cl(p.loyalty + 20); return `${nm(p)}は役員になった。名刺の肩書きを何度も眺めていた。`; } },
        { label: '出資して送り出す（1000万円）', hint: '数年後に結果がわかる', req: s => s.company.cash >= 1e7, reqText: '会社の現金1000万円', effect: (s, c, fx) => { const p = P(s, c); fx.ccash(s, -1e7); s.angel.push({ who: nm(p), resolveAt: s.turn + 30 + Math.floor(Math.random() * 20), done: false }); if (p) leave(s, p); s.legacy.people = (s.legacy.people || 0) + 1; return '「必ず恩返しします」。あなたの会社から、初めての独立者が生まれた。'; } },
        { label: '笑って送り出す', hint: '業界内の評判＋', effect: (s, c, fx) => { const p = P(s, c); if (p) leave(s, p); fx.rep(s, 'industry', 3); s.legacy.people = (s.legacy.people || 0) + 1; return '開店の日、大きな花を贈った。'; } },
      ],
    },
    {
      id: 'mgr_good', autoPick: 1, cat: '事業', title: '部下の工夫が当たった', cooldown: 8, weight: 2.2,
      cond: s => (s.staff || []).some(p => p.assigned),
      setup: s => { const p = pickStaff(s, p => p.assigned); if (!p) return null; return { pid: p.id, biz: s.businesses.find(b => b.id === p.assigned) }; },
      text: (s, c) => `「${c.biz.name}」で、${nm(P(s, c))}が考えた新しいやり方が評判を呼んでいる。`,
      choices: [
        { label: '金一封を出す（50万円）', hint: '忠誠＋・品質＋', effect: (s, c, fx) => { const p = P(s, c); fx.ccash(s, -500000); if (p) p.loyalty = cl(p.loyalty + 12); c.biz.quality = cl(c.biz.quality + 5); return '全社員の前で表彰した。ほかの社員も燃えている。'; } },
        { label: '言葉でねぎらう', hint: '品質＋', effect: (s, c) => { const p = P(s, c); if (p) p.loyalty = cl(p.loyalty + 4); c.biz.quality = cl(c.biz.quality + 4); return '「よくやった」。それだけで十分だったようだ。'; } },
      ],
    },

    // ---------------- 人脈との出会い ----------------
    meetEvent('banker', '商工会の勉強会', s => NA.engine.companyValue(s) > 3e7, '商工会の勉強会で、灯浦信用金庫の営業部長・大河内誠が隣の席になった。休憩時間、向こうから名刺を差し出してきた。', '名刺を交換する'),
    meetEvent('politician', '夏祭りの夜', s => s.rep.common > 5, '桜台の夏祭りで、法被姿の市議会議員・早瀬恭子に声をかけられた。「あなたの店、うちの母が大ファンなのよ」', '一緒に神輿を担ぐ'),
    meetEvent('journalist', '地元紙の取材', s => s.businesses.reduce((a, b) => a + b.sites.length, 0) >= 3, '灯浦新報の記者・三上遼が取材に来た。「十年前の屋台の記事、覚えてます？ あれ、僕が書いたんです」', '飲みに誘う'),
    meetEvent('headhunter', '一通のメール', s => (s.staff || []).length >= 1, '「人材でお困りではありませんか」。ヘッドハンターの九条さやかから、妙に具体的なメールが届いた。', '会ってみる'),
    meetEvent('professor', '大学からの講演依頼', s => s.player.age >= 30 && s.businesses.length >= 2, '灯浦大学の森下教授から、学生向けに講演してほしいと依頼が来た。', '引き受ける'),
    meetEvent('rivalboss', '業界の会合', s => s.businesses.reduce((a, b) => a + b.sites.length, 0) >= 8, '外食業界の会合で、麺道楽の鬼塚社長がグラスを持って近づいてきた。「お前が噂の若造か」', '受けて立つ'),
    meetEvent('investor', 'ベンチャーの交流会', s => NA.engine.companyValue(s) > 5e8, '交流会で、IT長者の鷹野隼人が名刺を渡してきた。「あなたの会社、面白い。一度話しましょう」', '話を聞く'),
    meetEvent('elder', '会頭からの呼び出し', s => s.rep.industry >= 15, '商工会議所の西園寺会頭から、料亭への呼び出しがかかった。値踏みされに行くようなものだ。', '出向く'),
    meetEvent('landlord', '地主の昼食会', s => s.businesses.reduce((a, b) => a + b.sites.length, 0) >= 4, 'みどり野の大地主・権藤源三が、あなたの店を気に入ったらしい。昼飯に誘われた。', 'ご一緒する'),
    meetEvent('actress', '撮影のロケ地', s => s.businesses.some(b => b.awareness >= 50), '女優の白石茜のドラマのロケが、あなたの店の前で行われた。休憩中、彼女が店に入ってきた。', 'サインをもらう'),
    {
      id: 'contact_favor', autoPick: 1, cat: '人生', title: '人脈からの頼みごと', cooldown: 12, weight: 2,
      cond: s => (s.contacts || []).filter(c => c.cid !== 'friend').length >= 1,
      setup: s => { const l = s.contacts.filter(c => c.cid !== 'friend'); const c = l[Math.floor(Math.random() * l.length)]; return { cid: c.cid, amt: Math.max(1e6, Math.round(NA.engine.companyValue(s) * 0.003 / 1e5) * 1e5) }; },
      text: (s, c) => { const d = def(c.cid); return `${d.title}の${d.name}から相談があった。「実は、ある催しに協賛してくれる会社を探していてね……」（${NA.engine.fmt(c.amt)}）`; },
      choices: [
        { label: '協賛する', hint: '会社の現金から・好感度大幅アップ', effect: (s, c, fx) => { fx.ccash(s, -c.amt); const card = s.contacts.find(x => x.cid === c.cid); if (card) card.favor = cl(card.favor + 20); fx.rep(s, 'common', 1); return '「恩に着るよ」。この借りは、いつか返ってくるだろう。'; } },
        { label: '丁重に断る', hint: '好感度ダウン', effect: (s, c) => { const card = s.contacts.find(x => x.cid === c.cid); if (card) card.favor = cl(card.favor - 12); return '「そうか、残念だ」。電話の声が少し冷たかった。'; } },
      ],
    },

    // ---------------- 新しい業界 ----------------
    {
      id: 'season_end', cat: '社会', title: 'シーズン終了', major: true, cooldown: 0, weight: 0, // engine が10月に起こす
      cond: () => false, setup: () => null,
      text: (s, c) => c.rank === 1 ? `${c.biz ? c.biz.name : '灯浦シーガルズ'}、優勝！ 灯浦の町が揺れている。商店街には紙吹雪が舞い、知らない人同士が抱き合っている。` : c.rank <= 3 ? `今季の${c.biz ? c.biz.name : ''}は${c.rank}位。優勝は${c.champ}だった。あと一歩。` : `今季の${c.biz ? c.biz.name : ''}は6チーム中${c.rank}位に沈んだ。スタンドからは厳しいヤジが飛んでいる。`,
      choices: [
        { label: '続ける', hint: '', effect: (s, c, fx) => {
          if (c.rank === 1) { fx.rep(s, 'common', 12); fx.attention(s, 10); fx.happy(s, 10); if (c.biz) c.biz.awareness = cl(c.biz.awareness + 15); const n = (s.honors.filter(h => h.type === 'champion').length) + 1; fx.honor(s, `プロ野球 優勝${n > 1 ? `（${n}回目）` : ''}`, 'champion', `灯浦シーガルズが優勝した。町じゅうで優勝パレードが開かれた`); return 'オープンカーから見た灯浦の町は、人で埋めつくされていた。'; }
          if (c.rank <= 3) { fx.rep(s, 'common', 3); return '来季こそ、と町の誰もが言っている。'; }
          fx.rep(s, 'common', -3); if (c.biz) c.biz.awareness = cl(c.biz.awareness - 5); return '「オーナーは本気なのか」と地元紙に書かれた。';
        } },
        { label: '監督を替える（5000万円）', hint: 'チームの強さ＋', req: (s, c) => c.rank > 1 && s.company.cash >= 5e7, reqText: '優勝以外・会社の現金5000万円', effect: (s, c, fx) => { fx.ccash(s, -5e7); if (c.biz) c.biz.quality = cl(c.biz.quality + 8); return '名将・榊原を新監督に迎えた。キャンプから空気が違う。'; } },
      ],
    },
    {
      id: 'media_scoop', cat: 'メディア', title: '記者が掴んだネタ', major: true, cooldown: 0, weight: 0, // 特集のときに起こる
      cond: () => false, setup: () => null,
      text: () => '自社の記者が、市の幹部と大手業者の癒着の証拠を掴んだ。記事にすれば大スクープ。ただし、政界を敵に回す。',
      choices: [
        { label: '堂々と報じる', hint: '庶民＋・政界−・知名度大幅アップ', effect: (s, c, fx) => { fx.rep(s, 'common', 8); fx.rep(s, 'politics', -10); fx.attention(s, 8); if (c.biz) { c.biz.awareness = cl(c.biz.awareness + 15); c.biz.quality = cl(c.biz.quality + 6); } return '号外が出た。市長は会見で頭を下げ、あなたのメディアは一躍有名になった。'; } },
        { label: '握りつぶす', hint: '政界＋・メディアの品質−', effect: (s, c, fx) => { fx.rep(s, 'politics', 6); if (c.biz) c.biz.quality = cl(c.biz.quality - 8); return '記事はボツになった。担当の記者は、翌月辞めていった。'; } },
        { label: '取引材料にする', hint: '政界大幅＋・バレると大炎上', effect: (s, c, fx) => { fx.rep(s, 'politics', 12); s.flags.scandalUntil = s.turn + 36; if (fx.chance(0.3)) { fx.rep(s, 'common', -14 * fx.media(s)); fx.attention(s, 18); return '取引の録音が流出した。「報道を売ったメディア王」と書き立てられている。'; } return '市の幹部は青い顔で、こちらの頼みをいくつか聞いてくれることになった。'; } },
      ],
    },
    {
      id: 'game_bug', autoPick: 0, cat: '事業', title: '新作に致命的な不具合', cooldown: 12, weight: 2,
      cond: s => { const b = bizOf(s, 'it'); return !!b && b.titles && b.titles.some(t => s.turn - t.turn <= 2); },
      setup: s => ({ biz: bizOf(s, 'it') }),
      text: (s, c) => `「${c.biz.name}」の最新作で、セーブデータが消える不具合が見つかった。ネットは怒りの声で溢れている。`,
      choices: [
        { label: '全社で徹夜して修正する', hint: '費用・品質と信用を守る', effect: (s, c, fx) => { fx.ccash(s, -Math.max(1e7, fx.big(s, 1e7, 0.03))); c.biz.quality = cl(c.biz.quality + 3); c.biz.morale = cl(c.biz.morale - 6); return '三日で修正版を配信した。「対応が早い」と逆に評価が上がった。'; } },
        { label: 'お詫びのアイテムを配る', hint: '安上がり・運しだい', effect: (s, c, fx) => { if (fx.chance(0.5)) return 'お詫びのアイテムが好評で、騒ぎは収まった。'; c.biz.awareness = cl(c.biz.awareness - 10); fx.rep(s, 'common', -3); return '「アイテムで誤魔化すな」とさらに燃えた。'; } },
      ],
    },
    {
      id: 'talent_scandal', cat: 'メディア', title: '所属タレントのスキャンダル', major: true, cooldown: 14, weight: 2,
      cond: s => { const b = bizOf(s, 'talent'); return !!b && b.roster.some(t => t.fame >= 25); },
      setup: s => { const b = bizOf(s, 'talent'); const l = b.roster.filter(t => t.fame >= 25); const t = l[Math.floor(Math.random() * l.length)]; return { biz: b, tname: t.name }; },
      text: (s, c) => `週刊誌が、所属タレントの${c.tname}の深夜の泥酔騒ぎを報じた。ワイドショーが連日取り上げている。`,
      choices: [
        { label: '記者会見で謝罪させる', hint: '人気ダウン・評判は守る', effect: (s, c, fx) => { const t = c.biz.roster.find(x => x.name === c.tname); if (t) t.fame = Math.max(0, t.fame - 14); fx.rep(s, 'common', 1); return '涙の会見だった。半年もすれば、世間は忘れるだろう。'; } },
        { label: 'かばい通す', hint: '人気は保つ・庶民の評判ダウン', effect: (s, c, fx) => { fx.rep(s, 'common', -5 * fx.media(s) * (NA.s2.synergyMods(s)._scandal || 1)); fx.attention(s, 6); return '「事務所の対応が甘い」と叩かれたが、本人の人気は意外と落ちなかった。'; } },
        { label: '契約を解除する', hint: 'タレントを失う・庶民の評判＋', effect: (s, c, fx) => { c.biz.roster = c.biz.roster.filter(x => x.name !== c.tname); fx.rep(s, 'common', 2); c.biz.morale = cl(c.biz.morale - 8); return '「厳しい処分」と評価する声もあるが、ほかのタレントは不安げだ。'; } },
      ],
    },
    {
      id: 'talent_drama', autoPick: 0, cat: '事業', title: '連続ドラマの主演オファー', cooldown: 10, weight: 2,
      cond: s => { const b = bizOf(s, 'talent'); return !!b && b.roster.some(t => t.fame >= 15 && t.fame < 80); },
      setup: s => { const b = bizOf(s, 'talent'); const l = b.roster.filter(t => t.fame >= 15 && t.fame < 80); const t = l[Math.floor(Math.random() * l.length)]; return { biz: b, tname: t.name }; },
      text: (s, c) => `大手テレビ局から、${c.tname}に月9ドラマの主演オファーが来た。ただし、ほかの仕事はすべて止めることになる。`,
      choices: [
        { label: '受ける', hint: '人気大幅アップ（運しだい）', effect: (s, c, fx) => { const t = c.biz.roster.find(x => x.name === c.tname); if (!t) return '……'; if (fx.chance(0.6 + c.biz.quality / 300)) { t.fame = cl(t.fame + 18); t.pot = cl(t.pot + 6); return 'ドラマは最終回視聴率25%。一夜にして国民的スターだ。'; } t.fame = cl(t.fame + 4); return 'ドラマは不発だった。それでも顔は売れた。'; } },
        { label: '断って今の仕事を続ける', hint: '', effect: () => '「次はもっといい話を持ってきます」と局のプロデューサーは言った。' },
      ],
    },
    {
      id: 'farm_weather', autoPick: 1, cat: '社会', title: '季節外れの霜', cooldown: 18, weight: 1.8,
      cond: s => !!bizOf(s, 'agri'),
      setup: s => ({ biz: bizOf(s, 'agri') }),
      text: (s, c) => `四月なのに霜が降りた。「${c.biz.name}」の畑の苗が危ない。`,
      choices: [
        { label: '徹夜で火を焚いて守る', hint: '費用・品質を守る', effect: (s, c, fx) => { fx.ccash(s, -800000 * c.biz.sites.length); c.biz.morale = cl(c.biz.morale + 4); return '畑のあちこちで焚き火が揺れた。苗はほとんど無事だった。'; } },
        { label: '諦めて植え直す', hint: '品質ダウン', effect: (s, c) => { c.biz.quality = cl(c.biz.quality - 10); return '今年の収穫は少し遅れそうだ。'; } },
      ],
    },
    {
      id: 'food_boom', autoPick: 1, cat: '社会', title: '健康野菜ブーム', cooldown: 30, weight: 1.5,
      cond: s => !!bizOf(s, 'agri'),
      setup: s => ({ biz: bizOf(s, 'agri') }),
      text: () => 'テレビの健康番組がきっかけで、地元の有機野菜が飛ぶように売れている。',
      choices: [
        { label: '直売所を増やして広告も出す', hint: '費用・知名度大幅アップ', effect: (s, c, fx) => { fx.ccash(s, -3e6); c.biz.awareness = cl(c.biz.awareness + 18); c.biz.boostUntil = s.turn + 6; return '週末の直売所には、隣町からも客が来るようになった。'; } },
        { label: 'いつもどおり出荷する', hint: '少し知名度＋', effect: (s, c) => { c.biz.awareness = cl(c.biz.awareness + 6); return 'ブームに浮かれず、いつもの野菜を届けた。'; } },
      ],
    },

    // ---------------- 世の中 ----------------
    {
      id: 'tax_audit', cat: '社会', title: '税務調査', major: true, cooldown: 48, weight: 1.2,
      cond: s => NA.engine.companyValue(s) > 3e8,
      setup: () => ({}),
      text: () => '灯浦税務署から、来週調査に入ると連絡があった。帳簿の隅から隅まで見られることになる。',
      choices: [
        { label: '税理士を雇って万全に備える', hint: '費用・安全', effect: (s, c, fx) => { fx.ccash(s, -Math.max(3e6, fx.big(s, 3e6, 0.01))); fx.rep(s, 'politics', 2); return '調査は三日で終わった。「よく整っていますね」と調査官が言った。'; } },
        { label: 'ありのまま受ける', hint: '運しだい', effect: (s, c, fx) => { const hidden = (s.staff || []).reduce((a, p) => a + p.embezzled, 0); if (hidden > 0) { fx.ccash(s, -hidden * 0.5); fx.rep(s, 'industry', -3); return `部下の使い込み${NA.engine.fmt(hidden)}が見つかり、申告漏れとして追徴課税された。`; } if (fx.chance(0.3)) { const pen = Math.max(5e6, fx.big(s, 5e6, 0.03)); fx.ccash(s, -pen); return `経費の解釈で見解が分かれ、${NA.engine.fmt(pen)}を追加で納めた。`; } return '問題なし。拍子抜けするほどあっさり終わった。'; } },
      ],
    },
    {
      id: 'ramen_boom', autoPick: 0, cat: '社会', title: 'ラーメンブーム到来', cooldown: 48, weight: 1.3,
      cond: s => !!bizOf(s, 'ramen'), setup: s => ({ biz: bizOf(s, 'ramen') }),
      text: () => 'テレビのラーメン特集が火をつけ、灯浦に空前のラーメンブームが来た。どの店にも行列ができている。',
      choices: [
        { label: '限定メニューで波に乗る', hint: '費用・4か月客が増える', effect: (s, c, fx) => { fx.ccash(s, -1e6); c.biz.boostUntil = s.turn + 4; c.biz.awareness = cl(c.biz.awareness + 8); return '限定の「灯浦ブラック」は毎日完売した。'; } },
        { label: 'いつもの一杯を出し続ける', hint: '品質＋', effect: (s, c) => { c.biz.quality = cl(c.biz.quality + 3); c.biz.boostUntil = s.turn + 2; return 'ブームが去っても、残る店でいよう。'; } },
      ],
    },
    {
      id: 'retro_boom', autoPick: 0, cat: '社会', title: '90年代ファッションの再流行', cooldown: 48, weight: 1.3,
      cond: s => !!bizOf(s, 'furugi'), setup: s => ({ biz: bizOf(s, 'furugi') }),
      text: () => '若者のあいだで90年代の服が大流行。古着屋に高校生が押し寄せている。',
      choices: [
        { label: '倉庫の在庫を総ざらいして売る', hint: '費用・4か月客が増える', effect: (s, c, fx) => { fx.ccash(s, -8e5); c.biz.boostUntil = s.turn + 4; return '眠っていたスタジャンが、三倍の値段で売れていく。'; } },
        { label: '流行りに流されない', hint: '品質＋', effect: (s, c) => { c.biz.quality = cl(c.biz.quality + 3); return '定番の良さを信じた。'; } },
      ],
    },
    {
      id: 'inbound', autoPick: 0, cat: '社会', title: '外国人観光客が急増', cooldown: 48, weight: 1.3,
      cond: s => !!bizOf(s, 'hotel'), setup: s => ({ biz: bizOf(s, 'hotel') }),
      text: () => '灯浦港にクルーズ船の寄港が増え、外国人観光客が急増している。どこのホテルも満室だ。',
      choices: [
        { label: '多言語対応に投資する', hint: '費用・6か月稼働が上がる', effect: (s, c, fx) => { fx.ccash(s, -Math.max(1e7, fx.big(s, 1e7, 0.02))); c.biz.boostUntil = s.turn + 6; c.biz.awareness = cl(c.biz.awareness + 10); return 'フロントに五か国語の案内が並んだ。口コミサイトの評価が跳ね上がった。'; } },
        { label: '値上げで稼ぐ', hint: '価格帯「高」に', effect: (s, c) => { c.biz.price = 'high'; return '強気の料金設定にした。'; } },
      ],
    },
    {
      id: 'exam_reform', autoPick: 0, cat: '社会', title: '大学入試の制度改革', cooldown: 60, weight: 1.2,
      cond: s => !!bizOf(s, 'juku'), setup: s => ({ biz: bizOf(s, 'juku') }),
      text: () => '国が大学入試の大改革を発表した。保護者は不安でいっぱいだ。塾にとっては危機であり、好機でもある。',
      choices: [
        { label: '新しい入試の対策講座を作る', hint: '費用・品質大幅アップ', effect: (s, c, fx) => { fx.ccash(s, -2e6 * Math.max(1, c.biz.sites.length / 3)); c.biz.quality = cl(c.biz.quality + 10); c.biz.awareness = cl(c.biz.awareness + 6); return '説明会は満席。「あの塾は対応が早い」と評判になった。'; } },
        { label: '様子を見る', hint: '品質ダウン', effect: (s, c) => { c.biz.quality = cl(c.biz.quality - 6); return '他の塾に先を越された。'; } },
      ],
    },
    {
      id: 'award', autoPick: 0, cat: 'メディア', title: '経営者アワードにノミネート', cooldown: 36, weight: 1.3,
      cond: s => NA.engine.companyValue(s) > 1e9, setup: () => ({}),
      text: () => '「灯浦ビジネスアワード」の大賞候補に選ばれた。授賞式は来月、ホテルの大広間で開かれる。',
      choices: [
        { label: 'タキシードで出席する', hint: '富裕層・業界内の評判＋', effect: (s, c, fx) => { fx.pcash(s, -5e5); if (fx.chance(0.5)) { fx.rep(s, 'industry', 6); fx.rep(s, 'elite', 4); fx.attention(s, 4); fx.chron(s, '灯浦ビジネスアワードの大賞を受賞した'); return '大賞を受賞した。スピーチで屋台時代の話をすると、会場が静まりかえった。'; } fx.rep(s, 'industry', 2); return '大賞は逃したが、名刺が五十枚なくなった。'; } },
        { label: '仕事があると断る', hint: '', effect: () => '「らしいね」と業界の人は笑った。' },
      ],
    },
    {
      id: 'marathon', autoPick: 1, cat: '人生', title: '灯浦市民マラソン', cooldown: 24, weight: 1.4,
      cond: s => s.player.age < 70, setup: () => ({}),
      text: () => '来月の灯浦市民マラソンに、地元の経営者として招待された。フルマラソンだ。',
      choices: [
        { label: '走る', hint: '体力しだい・庶民の評判＋', effect: (s, c, fx) => { if (fx.chance(0.3 + s.player.stats.vitality / 150)) { fx.rep(s, 'common', 4); fx.health(s, 3); fx.stress(s, -8); return '完走した。ゴールでは社員たちが待っていた。'; } fx.health(s, -3); fx.rep(s, 'common', 2); return '30キロ地点で足がつった。それでも沿道の声援は温かかった。'; } },
        { label: '沿道で給水ボランティアをする', hint: '庶民の評判＋', effect: (s, c, fx) => { fx.rep(s, 'common', 2); fx.stress(s, -3); return '「社長自ら紙コップを配ってる」と小さな話題になった。'; } },
      ],
    },
    {
      id: 'pos_offer', autoPick: 1, cat: '事業', title: '業務システムの売り込み', cooldown: 30, weight: 1.4,
      cond: s => s.businesses.reduce((a, b) => a + b.sites.length, 0) >= 6, setup: () => ({}),
      text: () => 'IT企業の営業が、全店の売上と在庫をつなぐ業務システムを売り込みに来た。導入費は安くない。',
      choices: [
        { label: '全事業に導入する', hint: '費用・全事業の品質＋3・士気＋', effect: (s, c, fx) => { fx.ccash(s, -Math.max(5e6, fx.big(s, 5e6, 0.02))); for (const b of s.businesses) { b.quality = cl(b.quality + 3); b.morale = cl(b.morale + 2); } return 'はじめは戸惑った現場も、半年で手放せなくなった。'; } },
        { label: '今のやり方で十分だ', hint: '', effect: () => '営業は名刺を置いて帰っていった。' },
      ],
    },
    {
      id: 'franchise_offer', autoPick: 1, cat: '事業', title: 'フランチャイズの申し込み', cooldown: 30, weight: 1.4,
      cond: s => s.businesses.some(b => (b.model === 'flow' || b.model === 'stock') && b.sites.length >= 5 && b.awareness >= 50),
      setup: (s, fx) => ({ biz: fx.randomBiz(s, b => (b.model === 'flow' || b.model === 'stock') && b.sites.length >= 5 && b.awareness >= 50) }),
      text: (s, c) => `隣の県の実業家が「${c.biz.name}」の看板を使わせてほしいと言ってきた。加盟金を払うという。`,
      choices: [
        { label: '加盟金をもらって看板を貸す', hint: '現金＋・品質が落ちる心配', effect: (s, c, fx) => { const amt = 2e6 * c.biz.sites.length; fx.ccash(s, amt); c.biz.awareness = cl(c.biz.awareness + 6); if (fx.chance(0.35)) { c.biz.quality = cl(c.biz.quality - 5); return `加盟金${NA.engine.fmt(amt)}が入った。だが向こうの店の評判が悪く、こちらにも飛び火した。`; } return `加盟金${NA.engine.fmt(amt)}が入った。看板が県外にも広がった。`; } },
        { label: '看板は安売りしない', hint: '', effect: () => '「味は自分の目の届く範囲で守る」。' },
      ],
    },
  );
})();
