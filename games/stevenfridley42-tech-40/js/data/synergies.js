// ============================================================
// 業界の組み合わせ（シナジー）
//  need: すべて持っていると発動。apply(m) で各事業の補正を書きかえる。
//  m[業界id] = { cust, cogs, labor, price, ad, decay, cap, fame }（倍率または加算）
// ============================================================
NA.SYNERGIES = [
  { id: 'farm_ramen', need: ['agri', 'ramen'], name: '産地直送のスープ', desc: '飲食の原価率 −6%', apply: m => { m.ramen.cogs -= 0.06; } },
  { id: 'farm_hotel', need: ['agri', 'hotel'], name: '地産地消の朝食', desc: 'ホテルの品質が落ちにくい（−40%）・稼働率 +3%', apply: m => { m.hotel.decay *= 0.6; m.hotel.cust *= 1.03; } },
  { id: 'hotel_ramen', need: ['hotel', 'ramen'], name: 'ホテルの名物レストラン', desc: 'ホテルの客単価 +5%・飲食の知名度が落ちにくい', apply: m => { m.hotel.price *= 1.05; m.ramen.decayAware = 0.7; } },
  { id: 'estate_shops', need: ['realestate'], name: '自社ビル', desc: '自社ビルに入った自社の店は家賃が75%安い（1棟3軒まで）', apply: () => {} },
  { id: 'media_all', need: ['media'], name: '自社メディア', desc: '全事業の広告の効き目 ×1.5・スキャンダルの炎上が小さくなる', apply: m => { for (const k in m) m[k].ad *= 1.5; m._scandal = 0.6; } },
  { id: 'talent_media', need: ['talent', 'media'], name: '看板タレント', desc: 'メディアの読者・視聴者 +15%・タレントの人気が上がりやすい', apply: m => { m.media.cust *= 1.15; m.talent.fame *= 1.3; } },
  { id: 'talent_furugi', need: ['talent', 'furugi'], name: 'タレントのコラボ服', desc: '古着の客 +12%', apply: m => { m.furugi.cust *= 1.12; } },
  { id: 'juku_media', need: ['juku', 'media'], name: '参考書の出版', desc: '塾の品質が落ちにくい（−30%）・メディアの売上 +8%', apply: m => { m.juku.decay *= 0.7; m.media.price *= 1.08; } },
  { id: 'it_all', need: ['it'], name: '業務のIT化', desc: 'ほかの全事業の人件費 −5%', apply: m => { for (const k in m) if (k !== 'it') m[k].labor *= 0.95; } },
  { id: 'it_juku', need: ['it', 'juku'], name: 'オンライン授業', desc: '塾の1教室あたりの生徒の上限 +30%', apply: m => { m.juku.cap *= 1.3; } },
  { id: 'sports_ramen', need: ['sports', 'ramen'], name: 'スタジアムグルメ', desc: '飲食の客 +5%', apply: m => { m.ramen.cust *= 1.05; } },
  { id: 'sports_media', need: ['sports', 'media'], name: '試合の中継権', desc: 'スポーツチームの売上 +15%', apply: m => { m.sports.price *= 1.15; } },
  { id: 'it_talent', need: ['it', 'talent'], name: 'ゲームの声優起用', desc: 'ゲームのヒット率が上がる・タレントの人気 +', apply: m => { m.it.hit = (m.it.hit || 0) + 6; m.talent.fame *= 1.1; } },
];
