// ============================================================
// 住まい・内装・乗り物・学び・パーティー
// ============================================================

// kind: main=本宅（1つだけ）, villa=別荘（いくつでも）
// rent>0 は賃貸（資産にならない）。price>0 は購入。
NA.HOMES = [
  { id: 'oneroom', kind: 'main', grade: 1, name: 'ワンルーム', place: '桜台の木造アパート2階', rent: 60000, price: 0, upkeep: 0,
    happy: 0, stressRecover: 0, desc: '六畳一間。壁が薄く、隣の部屋のテレビの音がする。夢だけは広い。', effects: [] },
  { id: '2ldk', kind: 'main', grade: 2, name: '2LDKのマンション', place: '駅まで徒歩8分の分譲賃貸', rent: 160000, price: 0, upkeep: 0,
    happy: 4, stressRecover: 1, desc: '寝室と仕事部屋が分かれる。友人を呼べる広さ。', effects: ['幸福度 +4', 'ストレス回復 +1'] },
  { id: 'house', kind: 'main', grade: 3, name: '郊外の一軒家', place: 'みどり野の庭つき一戸建て', rent: 0, price: 60000000, upkeep: 40000,
    happy: 8, stressRecover: 2, family: 10, desc: '芝生の庭と、犬小屋を置ける場所。家族の笑い声が似合う家。', effects: ['幸福度 +8', '家族の絆が深まりやすい'] },
  { id: 'kominka', kind: 'main', grade: 3, name: '古民家', place: '旧街道沿いの築百年の屋敷', rent: 0, price: 85000000, upkeep: 90000,
    happy: 9, stressRecover: 3, culture: true, desc: '太い梁と土間。冬は寒いが、書や陶芸の先生がふらりと訪ねてくる。', effects: ['幸福度 +9', '文化人と縁ができる（富裕層・文化界の評判がじわじわ上がる）'] },
  { id: 'tower', kind: 'main', grade: 4, name: 'タワマンの上層階', place: '錦町ベイタワー 48階', rent: 0, price: 200000000, upkeep: 250000,
    happy: 12, stressRecover: 2, entrepreneur: true, desc: '夜景が足元に広がる。ラウンジで若い起業家たちと顔を合わせる。', effects: ['幸福度 +12', '起業家の人脈（業界内の評判がじわじわ上がる）', '世間の目 +8'] , attention: 8 },
  { id: 'mansion', kind: 'main', grade: 5, name: '都心の邸宅', place: '錦町一丁目・鉄門の屋敷', rent: 0, price: 1000000000, upkeep: 1500000,
    happy: 18, stressRecover: 4, party: true, desc: '車寄せと大広間。ここでは誰を招くかが、そのまま力になる。', effects: ['幸福度 +18', 'ホームパーティーを開ける', '世間の目 +15'], attention: 15 },
  // ---- 別荘 ----
  { id: 'villa_mountain', kind: 'villa', grade: 6, name: '山の別荘', place: '霧ヶ峰高原', rent: 0, price: 180000000, upkeep: 300000,
    happy: 6, stressRecover: 6, health: 0.12, desc: '白樺の林と暖炉。電話の電波が一本しか立たないのがいい。', effects: ['幸福度 +6', 'ストレス回復 +6', '健康の回復 +'] },
  { id: 'villa_sea', kind: 'villa', grade: 6, name: '海辺の別荘', place: '白浜岬', rent: 0, price: 320000000, upkeep: 500000,
    happy: 8, stressRecover: 7, health: 0.12, desc: '波の音で目が覚める。テラスから夕日が海に沈む。', effects: ['幸福度 +8', 'ストレス回復 +7', '健康の回復 +'], attention: 4 },
  { id: 'villa_abroad', kind: 'villa', grade: 6, name: '海外の別荘', place: '南仏の丘の上', rent: 0, price: 800000000, upkeep: 1200000,
    happy: 12, stressRecover: 8, health: 0.15, desc: 'オリーブ畑とプール。年に一度、誰にも邪魔されない一か月を。', effects: ['幸福度 +12', 'ストレス回復 +8', '健康の回復 +', '富裕層の評判 +'], attention: 8, elite: true },
  { id: 'island', kind: 'villa', grade: 7, name: '島', place: '南の海に浮かぶ「ひだまり島」', rent: 0, price: 10000000000, upkeep: 20000000,
    happy: 25, stressRecover: 12, health: 0.25, desc: '桟橋、灯台、自分だけの浜。島の名前に、あなたの名を刻むこともできる。', effects: ['幸福度 +25', 'ストレス回復 +12', '健康の回復 ++', '世間の目 +30'], attention: 30, elite: true },
];

// 内装・設備（住まいのグレードがminGrade以上で置ける）
NA.INTERIORS = [
  { id: 'furniture', name: '良い家具', price: 1500000, minGrade: 1, upkeep: 0, desc: '座り心地のいいソファ。幸福度 +3', happy: 3 },
  { id: 'study', name: '書斎', price: 5000000, minGrade: 2, upkeep: 0, desc: '本棚と大きな机。能力値が伸びやすくなる（×1.5）', statGrowth: 0.5 },
  { id: 'gym', name: 'ホームジム', price: 8000000, minGrade: 2, upkeep: 30000, desc: '朝の筋トレ。体力が少しずつ上がり、健康の衰えがゆるやかに', gym: true },
  { id: 'theater', name: 'ホームシアター', price: 12000000, minGrade: 3, upkeep: 0, desc: '週末は映画館。幸福度 +4、ストレス回復 +1', happy: 4, stressRecover: 1 },
  { id: 'cellar', name: 'ワインセラー', price: 30000000, minGrade: 3, upkeep: 50000, desc: '客人に一本開ける。富裕層・文化界の評判がじわじわ上がる', elite: 0.15, happy: 2 },
  { id: 'teahouse', name: '茶室', price: 50000000, minGrade: 3, upkeep: 50000, desc: '四畳半の静けさ。ストレス回復 +3、文化界の評判 +', stressRecover: 3, elite: 0.12 },
  { id: 'garden', name: '日本庭園', price: 120000000, minGrade: 4, upkeep: 300000, desc: '池に錦鯉。幸福度 +5、ストレス回復 +2、来客の評判が上がる', happy: 5, stressRecover: 2, elite: 0.1 },
  { id: 'butler', name: '執事を雇う', price: 0, minGrade: 5, upkeep: 1200000, desc: '暮らしのことを全部まかせられる。ストレス回復 +4、仕事量の負担 -1', stressRecover: 4, workload: -1 },
];

// 乗り物：inspect＝1か月に使える視察ポイント
NA.VEHICLES = [
  { id: 'bicycle', name: '自転車', price: 0, upkeep: 0, inspect: 2, attention: 0, happy: 0, desc: '坂道はきつい。でも町の匂いがよくわかる。' },
  { id: 'usedcar', name: '中古の軽自動車', price: 800000, upkeep: 30000, inspect: 3, attention: 0, happy: 1, desc: '走行距離12万キロ。エアコンの効きは気分しだい。' },
  { id: 'luxury', name: '高級セダン', price: 15000000, upkeep: 150000, inspect: 4, attention: 4, happy: 3, desc: '取引先の目が変わる。後部座席で資料が読める。', elite: 0.05 },
  { id: 'chauffeur', name: '運転手つきの車', price: 30000000, upkeep: 650000, inspect: 6, attention: 6, happy: 4, desc: '移動時間がまるごと仕事と睡眠になる。ストレス回復 +2', stressRecover: 2 },
  { id: 'heli', name: 'ヘリコプター', price: 500000000, upkeep: 5000000, inspect: 10, attention: 14, happy: 6, desc: '屋上から屋上へ。地方の拠点にも日帰りで行ける。', stressRecover: 2 },
  { id: 'jet', name: 'プライベートジェット', price: 5000000000, upkeep: 30000000, inspect: 16, attention: 25, happy: 9, desc: '世界が日帰り圏内に。富裕層の集まりにも顔が出せる。', elite: 0.2, stressRecover: 3 },
];

// 学びへの投資（月に1回）
NA.LEARNING = [
  { id: 'books', name: '本とセミナー', price: 50000, desc: '好きな能力値 +1', gain: 1, stress: 0 },
  { id: 'school', name: '夜間の経営スクール', price: 600000, desc: '好きな能力値 +3、ストレス +6', gain: 3, stress: 6 },
  { id: 'mentor', name: '大物経営者の個人指導', price: 8000000, desc: '好きな能力値 +6、業界内の評判 +2', gain: 6, stress: 2, rep: { industry: 2 } },
];

// 邸宅でのホームパーティー
NA.PARTIES = [
  { id: 'business', name: '財界の人々を招く', price: 5000000, rep: { industry: 6, elite: 3 }, desc: '業界内の評判が上がる。商談のきっかけも。' },
  { id: 'culture', name: '文化人を招く', price: 4000000, rep: { elite: 8 }, desc: '富裕層・文化界の評判が上がる。' },
  { id: 'politics', name: '政治家を招く', price: 6000000, rep: { politics: 7, common: -1 }, desc: '政界の評判が上がる。庶民の目は少し冷たい。' },
  { id: 'local', name: '近所と商店街の人を招く', price: 2000000, rep: { common: 6 }, desc: '庶民の評判が上がる。手土産が気が利いていれば、なお良し。' },
];

// 休暇
NA.VACATIONS = [
  { id: 'onsen', name: '近場の温泉', price: 100000, stress: -12, happy: 3, desc: 'ストレス -12。今月は視察できない。' },
  { id: 'abroad', name: '海外旅行', price: 1500000, stress: -25, happy: 6, desc: 'ストレス -25。今月は視察できない。' },
  { id: 'world', name: '世界一周クルーズ（3か月分）', price: 30000000, stress: -60, happy: 15, desc: 'ストレス大回復。今月は視察できない。', attention: 3 },
];
