// ============================================================
// 段階4で増えた出来事（代替わり・先代・市長選）
// ============================================================
(function () {
  const cl = v => Math.max(0, Math.min(100, v));
  const queued = () => false;
  const gen = s => s.generation || 1;
  const parent = s => s.family && s.family.parent;

  NA.EVENTS.push(
    {
      id: 'succession', cat: '人生', title: '代替わり', major: true, cooldown: 0, weight: 0, cond: queued, setup: () => null,
      text: (s, c) => {
        const f = NA.engine.fmt;
        let t = `${c.prev}${c.retired ? 'が引退し' : 'が世を去り'}、${s.player.sei} ${s.player.mei}が${gen(s)}代目の社長になった。相続税は${f(c.tax)}。`;
        if (c.fromCompany > 0) t += `個人の現金では足りず、${f(c.fromCompany)}を会社から払った。`;
        if (c.claimed > 0) t += `兄弟姉妹が遺産の取り分を求め、${f(c.claimed)}を渡した。`;
        return t + '就任のあいさつで、何を語ろうか。';
      },
      choices: [
        { label: '先代のやり方を守ると誓う', hint: '部下の忠誠＋・庶民の評判＋', effect: (s, c, fx) => { for (const p of s.staff) p.loyalty = cl(p.loyalty + 10); fx.rep(s, 'common', 3); return '古参の店長が、目頭を押さえていた。'; } },
        { label: '改革を宣言する', hint: '商才＋・業界内の評判＋・士気－', effect: (s, c, fx) => { fx.stat(s, 'business', 5); fx.rep(s, 'industry', 5); for (const b of s.businesses) b.morale = cl(b.morale - 6); return '「新しい時代を始めます」。会場がざわついた。'; } },
        { label: '「まだ何もわかりません」と頭を下げる', hint: '人望＋・ストレス－', effect: (s, c, fx) => { fx.stat(s, 'charm', 4); fx.stress(s, -6); return '正直な言葉に、拍手が起きた。'; } },
      ],
    },
    {
      id: 'parent_passed', cat: '人生', title: '先代との別れ', major: true, cooldown: 0, weight: 0, cond: queued, setup: () => null,
      text: (s, c) => `引退していた${c.name}が、静かに息を引き取った。枕元には、創業のころの屋台の写真が置いてあった。`,
      choices: [
        { label: '社葬で送る', hint: '1000万円・業界内と庶民の評判＋', req: s => s.company.cash >= 1e7, reqText: '会社の現金1000万円', effect: (s, c, fx) => { fx.ccash(s, -1e7); fx.rep(s, 'industry', 5); fx.rep(s, 'common', 4); fx.happy(s, -6); fx.chron(s, `先代・${c.name}を社葬で送った`, true); return '取引先、商店街の人、昔の常連客。長い長い列ができた。'; } },
        { label: '家族だけで見送る', hint: '幸福度－・ストレス－', effect: (s, c, fx) => { fx.happy(s, -4); fx.stress(s, -5); fx.chron(s, `先代・${c.name}を家族で見送った`, true); return '小さな式だった。それでいい、と先代なら言うだろう。'; } },
      ],
    },
    {
      id: 'founder_advice', cat: '人生', title: '先代からの電話', cooldown: 24, weight: 1.6,
      cond: s => !!(parent(s) && parent(s).alive),
      setup: () => ({}),
      text: (s) => `会長室に退いた${parent(s).name}から電話。「最近どうだ。ちょっと顔を出せ」`,
      choices: [
        { label: '話を聞きに行く', hint: '能力値＋', effect: (s, c, fx) => { const k = fx.pick(['business', 'negotiation', 'eye']); fx.stat(s, k, 3); return '昔話のなかに、今の悩みの答えが混じっていた。'; } },
        { label: '「もう口を出さないでください」', hint: '業界内の評判＋・幸福度－', effect: (s, c, fx) => { fx.rep(s, 'industry', 3); fx.happy(s, -3); return '電話の向こうで、少し笑った気配がした。'; } },
      ],
    },
    {
      id: 'old_guard', cat: '人材', title: '古参の反発', cooldown: 60, weight: 1.4,
      cond: s => gen(s) >= 2 && s.turn - ((s.genStart && s.genStart.turn) || 0) < 60 && s.staff.length >= 2,
      setup: (s, fx) => { const p = s.staff.slice().sort((a, b) => a.hiredTurn - b.hiredTurn)[0]; return { pid: p.id, who: `${p.sei} ${p.mei}` }; },
      text: (s, c) => `先代からの古参、${c.who}が会議で言った。「二代目のやり方には、ついていけません」`,
      choices: [
        { label: '頭を下げて知恵を借りる', hint: '忠誠＋・人望＋', effect: (s, c, fx) => { const p = s.staff.find(x => x.id === c.pid); if (p) p.loyalty = cl(p.loyalty + 18); fx.stat(s, 'charm', 2); return '「……そこまで言うなら」。翌朝、誰より早く出社していた。'; } },
        { label: '給料を上げて引き止める', hint: '月給＋', effect: (s, c, fx) => { const p = s.staff.find(x => x.id === c.pid); if (p) { p.salary = Math.round(p.salary * 1.2 / 10000) * 10000; p.loyalty = cl(p.loyalty + 10); } return '黙ってうなずいた。'; } },
        { label: '「嫌なら辞めてください」', hint: '辞めていく・業界内の評判＋', effect: (s, c, fx) => { const i = s.staff.findIndex(x => x.id === c.pid); if (i >= 0) s.staff.splice(i, 1); fx.rep(s, 'industry', 3); for (const p of s.staff) p.loyalty = cl(p.loyalty - 5); return `${c.who}は、その日のうちに荷物をまとめた。`; } },
      ],
    },
    {
      id: 'mayor_offer', cat: '社会', title: '市長選に出てほしい', major: true, cooldown: 120, weight: 2,
      cond: s => !s.flags.mayor && s.player.age >= 55 && s.rep.politics >= 65 && s.rep.common >= 55,
      setup: () => ({}),
      text: () => '商店街の会長と市議会の重鎮が、そろって訪ねてきた。「次の市長選、あなたしかいない」',
      choices: [
        { label: '出馬する', hint: '政界の評判＋・ストレス＋・人生の結末が変わる', effect: (s, c, fx) => {
          const win = Math.random() < 0.45 + (s.rep.common - 55) / 100 + (s.rep.politics - 65) / 150;
          if (!win) { fx.stress(s, 15); fx.happy(s, -6); fx.rep(s, 'politics', -5); return '僅差で敗れた。事務所のだるまの目は、片方だけのままだ。'; }
          s.flags.mayor = true; fx.rep(s, 'politics', 15); fx.rep(s, 'common', 8); fx.stress(s, 10);
          fx.chron(s, '灯浦市長選に当選した', true);
          return '当選！ 万歳の声が商店街に響いた。会社の経営は、少しずつ部下に任せていくことになる。';
        } },
        { label: '「私は商売人です」と断る', hint: '庶民の評判＋', effect: (s, c, fx) => { fx.rep(s, 'common', 4); return '「あなたらしい」と、会長は笑って帰っていった。'; } },
      ],
    },
  );
})();
