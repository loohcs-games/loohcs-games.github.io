// ============================================================
// 灯浦市の地図のデータ（区画の性格・名所・競合チェーン）
// ============================================================
NA.CITY = {
  N: 40,              // 40×40マス
  ROAD_EVERY: 6,      // 6マスごとに道路（x%6===3）
  RAIL_Y: 18,         // 線路の行
  BAY: 61,            // x+y がこれ以上は海
  SHORE: 57,          // x+y がこれ以上は湾岸
  COMPETITION: 0.035, // 同じ区画の競合1店につき客がこれだけ減る（1/(1+n×値)）

  DISTRICTS: {
    downtown:    { name: '錦町', label: '都心', color: '#7b5ea7', desc: 'オフィスと高層ビルの街。家賃は高いが、人の流れは灯浦一。' },
    station:     { name: '灯浦駅前', label: '駅前', color: '#c8553d', desc: '線路をはさんで店がひしめく。通勤客と学生が行き交う。' },
    residential: { name: '桜台', label: '住宅街', color: '#5a7d9a', desc: '古い商店街と団地、家族連れの街。口コミが早い。' },
    suburb:      { name: 'みどり野', label: '郊外', color: '#6a8f4e', desc: '畑と住宅と大型店。家賃は安いが、客はまばら。' },
  },

  // 名所：x,y は北の角のマス、w,d は大きさ
  LANDMARKS: [
    { id: 'station', name: '灯浦駅', x: 16, y: 16, w: 5, d: 2, kind: 'station', desc: '1日20万人が乗り降りする灯浦の玄関口。駅前の人通りはここから生まれる。' },
    { id: 'tower', name: '灯台タワー', x: 29, y: 11, w: 1, d: 1, kind: 'tower', desc: '灯浦のシンボル。昔の灯台をかたどった展望塔。夜は港を照らす。' },
    { id: 'cityhall', name: '灯浦市役所', x: 23, y: 4, w: 2, d: 2, kind: 'cityhall', desc: '許認可と補助金の窓口。政界の評判が高いと話が早い。', donate: 'politics' },
    { id: 'museum', name: '灯浦市立美術館', x: 31, y: 13, w: 2, d: 1, kind: 'museum', desc: '灯浦フィルの演奏会もここで開かれる。富裕層と文化人が集う。', donate: 'museum' },
    { id: 'univ', name: '灯浦大学', x: 5, y: 5, w: 2, d: 2, kind: 'univ', desc: 'あなたの母校。寄付が積もれば、構内にあなたの名前の建物が建つ。', donate: 'alma' },
    { id: 'arcade', name: '桜台商店街', x: 10, y: 12, w: 4, d: 1, kind: 'arcade', desc: 'アーケードの下に八百屋と惣菜屋が並ぶ。祭りの日は人でいっぱいになる。', donate: 'shotengai' },
    { id: 'stadium', name: 'みどり野球場', x: 5, y: 29, w: 2, d: 2, kind: 'stadium', desc: '少年野球の決勝もここ。スタンドの広告看板は町の顔。', donate: 'sports' },
    { id: 'shokudo', name: 'さくら子ども食堂', x: 13, y: 7, w: 1, d: 1, kind: 'small', desc: '町のおばちゃんたちが切り盛りする食堂。夕方になると子どもの声がする。', donate: 'kodomo' },
    { id: 'park', name: '灯浦中央公園', x: 22, y: 22, w: 5, d: 5, kind: 'park', desc: '池とケヤキ並木の大きな公園。週末は家族連れでにぎわう。', donate: 'nature' },
  ],

  // 競合チェーン（すべて架空）
  RIVALS: [
    { id: 'mendo', industry: 'ramen', name: '麺道楽', color: '#b23a3a', mark: '道', likes: { station: 3, downtown: 2, residential: 1, suburb: 1 } },
    { id: 'hokuto', industry: 'ramen', name: 'らーめん北斗', color: '#d9822b', mark: '北', likes: { residential: 2, suburb: 2, station: 1, downtown: 0.5 } },
    { id: 'shinasoba', industry: 'ramen', name: '支那そば 宵月', color: '#8a5a3b', mark: '宵', likes: { downtown: 2, station: 1, residential: 1, suburb: 0.3 } },
    { id: 'vking', industry: 'furugi', name: 'ヴィンテージ・キング', color: '#3d5a80', mark: 'V', likes: { station: 3, downtown: 2, residential: 0.5, suburb: 1 } },
    { id: 'mogura', industry: 'furugi', name: '古着のモグラ屋', color: '#7a6c5d', mark: 'モ', likes: { residential: 2, station: 1, suburb: 1, downtown: 0.3 } },
    { id: 'reuse', industry: 'furugi', name: 'リユース灯浦', color: '#4f9d69', mark: 'R', likes: { suburb: 3, residential: 1, station: 0.5, downtown: 0.2 } },
    { id: 'meisei', industry: 'juku', name: '明星アカデミー', color: '#2b6cb0', mark: '明', likes: { station: 3, downtown: 1, residential: 1, suburb: 0.5 } },
    { id: 'scrum', industry: 'juku', name: '個別指導スクラム', color: '#dd6b20', mark: 'ス', likes: { residential: 3, suburb: 1.5, station: 1, downtown: 0.3 } },
    { id: 'shingaku', industry: 'juku', name: '灯浦進学館', color: '#6b46c1', mark: '進', likes: { station: 2, residential: 1, downtown: 1, suburb: 0.3 } },
    { id: 'grand', industry: 'hotel', name: 'グランド灯浦', color: '#9c7a3c', mark: 'G', likes: { downtown: 3, station: 1, residential: 0, suburb: 0 } },
    { id: 'shinonome', industry: 'hotel', name: '東雲イン', color: '#38708f', mark: '東', likes: { station: 3, downtown: 1, residential: 1, suburb: 0.5 } },
    { id: 'kamome', industry: 'hotel', name: '宿屋かもめ', color: '#5c8a8a', mark: 'か', likes: { suburb: 3, residential: 0.5, station: 0, downtown: 0 } },
    { id: 'mitsuboshi', industry: 'realestate', name: '三ツ星地所', color: '#4a5568', mark: '三', likes: { downtown: 3, station: 2, residential: 1, suburb: 0.5 } },
  ],
  RIVAL_START: [1, 4],  // 開始時に1チェーンが持つ拠点の数（下限・上限）
  RIVAL_MAX: 150,       // 街全体の競合の拠点の上限
};
