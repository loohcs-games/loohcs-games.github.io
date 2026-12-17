// ============================================================
// 寄付先。effect(s, amount, power, fx) が返す文字列が成果として残る。
// power = 金額の効きめ（log目盛り。10万円=1, 100万=2, 1000万=3, 1億=4, 10億=5）
// ============================================================
NA.DONATION_AMOUNTS = [100000, 1000000, 10000000, 100000000, 1000000000];

NA.DONATIONS = [
  {
    id: 'alma', name: '母校の大学', icon: '学', org: '灯浦大学',
    desc: '優秀な卒業生があなたの会社を志望するようになる（全事業の士気と品質が上がりやすくなる）。累計額で建物に名前がつく。',
    local: false,
    effect(s, amt, p, fx) {
      fx.rep(s, 'elite', p * 0.8);
      s.bonus.talent = (s.bonus.talent || 0) + p * 0.6;
      const total = s.donations.byType.alma || 0;
      const named = [[100000000, `${s.player.sei}記念ホール`], [1000000000, `${s.player.sei}記念図書館`], [5000000000, `${s.player.sei}記念キャンパス`]];
      for (const [th, nm] of named) {
        if (total >= th && !s.honors.some(h => h.name === nm)) {
          fx.honor(s, nm, 'building', `灯浦大学に「${nm}」が建った`);
          return `感謝状とともに、構内に「${nm}」が建つことが決まった。`;
        }
      }
      return '学長から丁寧な礼状が届いた。就職説明会で学生の目の色が違う。';
    },
  },
  {
    id: 'shotengai', name: '地元の商店街・祭り', icon: '祭', org: '桜台商店街振興会',
    desc: '地域の庶民の評判が上がり、1年間、住宅街と駅前の出店費が安くなる。',
    local: true,
    effect(s, amt, p, fx) {
      fx.rep(s, 'common', p * 2.2);
      s.bonus.localOpenUntil = s.turn + 12;
      s.bonus.localOpenRate = Math.min(0.3, 0.08 * p);
      return `祭りの提灯に「${s.player.sei}」の名前が並んだ。商店街の会長が肩を叩いてくる。`;
    },
  },
  {
    id: 'museum', name: '美術館・オーケストラ', icon: '楽', org: '灯浦市立美術館／灯浦フィル',
    desc: '富裕層・文化界の評判が上がる。高級路線の事業や、高級住宅での暮らしと相性がいい。',
    local: false,
    effect(s, amt, p, fx) {
      fx.rep(s, 'elite', p * 2.5);
      return amt >= 100000000 ? '定期演奏会のプログラムの一頁目に、あなたの名前が載った。' : '招待券が届いた。ロビーで見知らぬ紳士に会釈される。';
    },
  },
  {
    id: 'disaster', name: '災害支援', icon: '救', org: '灯浦市災害義援金',
    desc: '災害が起きたときだけ寄付できる。早いほど効く。世間の目が高いのに黙っていると、叩かれることがある。',
    local: true, disasterOnly: true,
    effect(s, amt, p, fx) {
      const d = s.disaster;
      const speed = d ? Math.max(0.3, 1 - (s.turn - d.turn) * 0.25) : 0.3;
      fx.rep(s, 'common', p * 3.2 * speed);
      fx.rep(s, 'politics', p * 0.6 * speed);
      if (d) d.donated = true;
      return speed > 0.8 ? '真っ先に名乗り出た支援が、ニュースで大きく取り上げられた。' : '支援は届いた。少し出遅れたが、気持ちは伝わった。';
    },
  },
  {
    id: 'kodomo', name: '子ども食堂・奨学金', icon: '育', org: 'さくら子ども食堂ネット／灯浦奨学会',
    desc: '庶民の評判が上がる。何年か後、支援した子どもが立派に育って訪ねてくることがある（育てた人材）。',
    local: true,
    effect(s, amt, p, fx) {
      fx.rep(s, 'common', p * 1.6);
      const kids = Math.max(1, Math.round(p - 1));
      s.scholars.push({ turn: s.turn, power: p, count: kids, arrived: false });
      return `${kids}人の子どもに、腹いっぱいのごはんと参考書が届いた。`;
    },
  },
  {
    id: 'sports', name: 'スポーツ振興', icon: '球', org: '灯浦少年野球連盟',
    desc: '庶民の評判と、全事業の知名度が上がる。',
    local: true,
    effect(s, amt, p, fx) {
      fx.rep(s, 'common', p * 1.3);
      for (const b of s.businesses) b.awareness = fx.clamp(b.awareness + p * 1.2, 0, 100);
      return 'ユニフォームの袖にあなたの会社のロゴ。子どもたちの声が球場に響く。';
    },
  },
  {
    id: 'nature', name: '動物保護・環境団体', icon: '緑', org: 'ひうら里山の会',
    desc: '若い層を中心に評判が上がり、知名度が上がる。',
    local: false,
    effect(s, amt, p, fx) {
      fx.rep(s, 'common', p * 1.0);
      fx.rep(s, 'elite', p * 0.6);
      for (const b of s.businesses) b.awareness = fx.clamp(b.awareness + p * 0.8, 0, 100);
      return '保護された子犬の写真に、あなたへの感謝のメッセージが添えられていた。';
    },
  },
  {
    id: 'politics', name: '政治団体', icon: '政', org: '灯浦の未来をつくる会',
    desc: '政界の評判が上がる（許認可や補助金に効く）。ただし後でスキャンダルになる危険がある。',
    local: false,
    effect(s, amt, p, fx) {
      fx.rep(s, 'politics', p * 3);
      fx.rep(s, 'common', -p * 0.4);
      s.flags.politicalMoney = (s.flags.politicalMoney || 0) + p;
      return '先生の秘書から「今後ともよろしく」と電話があった。';
    },
  },
];
