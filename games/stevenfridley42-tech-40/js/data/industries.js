// ============================================================
// 業界の定義。新しい業界はここに足す。
// model: flow=来店型 / stock=在籍型（塾）/ rent=賃貸 / rooms=客室
// ============================================================
NA.INDUSTRIES = {
  ramen: {
    id: 'ramen', name: '飲食', short: 'ラーメン', icon: '麺', color: '#c8553d',
    starter: true,
    bizName: (sei) => `麺屋 ${sei}`,
    siteWord: '店', firstSiteWord: '屋台',
    pitch: '立地と味がすべて。駅前の一等地に出せば客は倍。スープを磨けばリピーターがつく。',
    feel: '立地と味',
    model: 'flow',
    baseCustomers: 1850,              // 住宅街・中価格での月の客数の目安
    unitPrice: { low: 780, mid: 980, high: 1550 },
    cogs: { low: 0.36, mid: 0.33, high: 0.38 },
    staffPerSite: 2, wage: 160000, custPerStaff: 900,
    rentBase: 100000, openCost: 6000000,
    other: 30000,
    trafficPower: 1.25,               // 立地の効きが強い
    qualityDecay: 0.5,
    stages: [[1, '屋台'], [2, '人気店'], [4, '小さなチェーン'], [10, '飲食チェーン'], [30, '大手外食グループ']],
    special: {
      name: '新メニューの開発', cost: 300000, perSite: 50000, cooldown: 4,
      desc: '試作を重ねて新しい一杯を出す。商才と目利きが高いほど当たりやすい。大当たりすると行列ができる。',
    },
    entry: { cash: 8000000, rep: { industry: 5 }, text: '会社の現金800万円以上・業界内の評判+5以上' },
  },
  furugi: {
    id: 'furugi', name: 'アパレル', short: '古着', icon: '衣', color: '#5a7d9a',
    starter: true,
    bizName: (sei) => `古着の${sei}商店`,
    siteWord: '店', firstSiteWord: '小さな店',
    pitch: '目利きと仕入れの勝負。同じ1枚でも、見る目があれば原価は半分。品揃えはすぐ古くなる。',
    feel: '目利きと仕入れ',
    model: 'flow',
    baseCustomers: 565,
    unitPrice: { low: 2400, mid: 4200, high: 9800 },
    cogs: { low: 0.46, mid: 0.42, high: 0.40 },
    cogsByEye: 0.22,                  // 目利き100で原価率がこれだけ下がる
    staffPerSite: 2, wage: 150000, custPerStaff: 280,
    rentBase: 90000, openCost: 5000000,
    other: 25000,
    trafficPower: 1.0,
    qualityDecay: 0.9,                // 品揃えは早く古くなる
    stages: [[1, '小さな古着屋'], [3, '人気セレクト'], [6, 'セレクトショップ網'], [15, 'アパレルチェーン'], [35, 'ファッション帝国']],
    special: {
      name: '海外への買い付け', cost: 400000, perSite: 60000, cooldown: 3,
      desc: '海の向こうの古着市へ。目利きが高いと掘り出し物で品揃えが一気に良くなり、半年間原価も下がる。偽物をつかむこともある。',
    },
    entry: { cash: 7000000, rep: { industry: 5 }, text: '会社の現金700万円以上・業界内の評判+5以上' },
  },
  juku: {
    id: 'juku', name: '教育', short: '学習塾', icon: '学', color: '#6a8f4e',
    starter: true,
    bizName: (sei) => `${sei}ゼミナール`,
    siteWord: '教室', firstSiteWord: '小さな教室',
    pitch: '講師と口コミ。生徒は一度来ればしばらく通う。合格実績が出ると春に生徒が押し寄せる。',
    feel: '講師と口コミ',
    model: 'stock', capBase: 90, studentsPerStaff: 32, startStudents: 6, schoolYear: true,
    baseStudents: 70,                 // 1教室で落ち着く生徒数の目安
    unitPrice: { low: 17000, mid: 25000, high: 42000 },  // 月謝
    cogs: { low: 0.08, mid: 0.08, high: 0.09 },
    staffPerSite: 1.5, wage: 170000,
    rentBase: 110000, openCost: 6500000,
    other: 30000,
    trafficPower: 0.8,                // 立地より口コミ
    qualityDecay: 0.4,
    stages: [[1, '町の塾'], [3, '評判の塾'], [6, '地域の進学塾'], [15, '大手予備校'], [40, '教育グループ']],
    special: {
      name: '有名講師の引き抜き', cost: 1500000, perSite: 100000, cooldown: 6,
      desc: 'よその人気講師を口説いて連れてくる。品質が大きく上がるが、業界内の評判は少し下がる。',
    },
    entry: { cash: 9000000, rep: { industry: 5 }, text: '会社の現金900万円以上・業界内の評判+5以上' },
  },
  realestate: {
    id: 'realestate', name: '不動産', short: 'ビル経営', icon: '建', color: '#8a6d3b',
    starter: false,
    bizName: (sei) => `${sei}地所`,
    siteWord: '棟', firstSiteWord: '棟',
    pitch: 'ビルを買ってテナントから家賃を取る。自社の店をビルに入れれば家賃がほぼ浮く。景気で地価が動く。',
    feel: '地価と入居率',
    model: 'rent',
    buildingCost: { suburb: 60000000, residential: 120000000, station: 300000000, downtown: 800000000 },
    grossYield: { suburb: 0.0094, residential: 0.0086, station: 0.0078, downtown: 0.0070 }, // 月の満室家賃 ÷ 購入額
    unitPrice: { low: 0.85, mid: 1.0, high: 1.22 },  // 家賃設定の倍率
    cogs: { low: 0.12, mid: 0.12, high: 0.14 },      // 管理・修繕
    staffPerSite: 0.5, wage: 300000,
    rentBase: 0, openCost: 0,
    other: 30000,
    selfTenantSlots: 3,               // 1棟に自社の店を何軒まで入れられるか
    selfTenantDiscount: 0.75,         // 入居した自社店舗の家賃の減り方
    qualityDecay: 0.3,
    stages: [[1, '大家さん'], [3, '地場の不動産会社'], [8, 'デベロッパー'], [20, '大手デベロッパー']],
    special: {
      name: '全館リノベーション', cost: 5000000, perSite: 4000000, cooldown: 12,
      desc: '共用部と外観を一新する。品質と知名度が上がり、地価の見直しで資産価値も少し上がる。',
    },
    entry: { cash: 70000000, rep: { industry: 10 }, text: '会社の現金7000万円以上・業界内の評判+10以上' },
  },
  hotel: {
    id: 'hotel', name: 'ホテル・旅館', short: 'ホテル', icon: '宿', color: '#7b5ea7',
    starter: false,
    bizName: (sei) => `${sei}ホテルズ`,
    siteWord: '館', firstSiteWord: '館',
    pitch: '客室を埋める商売。高級路線は富裕層の評判が命。景気が悪いと真っ先に空室が増える。',
    feel: '稼働率と格式',
    model: 'rooms',
    hotelCost: { suburb: 150000000, residential: 250000000, station: 500000000, downtown: 1200000000 },
    rooms: { suburb: 30, residential: 40, station: 80, downtown: 150 },
    hotelLabel: { suburb: '温泉旅館', residential: 'ビジネスホテル', station: 'シティホテル', downtown: 'ラグジュアリーホテル' },
    unitPrice: { low: 8500, mid: 15000, high: 38000 }, // 1泊
    cogs: { low: 0.32, mid: 0.34, high: 0.37 },
    staffPerRoom: 0.5, wage: 250000,
    rentBase: 0, openCost: 0,
    other: 400000,
    qualityDecay: 0.3,
    stages: [[1, '一軒宿'], [3, 'ホテルチェーン'], [8, 'ホテルグループ'], [20, '世界のホテル王']],
    special: {
      name: 'VIPの招待', cost: 8000000, perSite: 1000000, cooldown: 6,
      desc: '財界の大物や文化人を無料で招く。富裕層・文化界の評判と知名度が上がる。',
    },
    entry: { cash: 200000000, rep: { elite: 10, politics: 0 }, text: '会社の現金2億円以上・富裕層の評判+10以上・政界の評判0以上（営業許可）' },
  },
  // ---------------- 段階2で増えた業界 ----------------
  agri: {
    id: 'agri', name: '農業・食品', short: '農園', icon: '農', color: '#7a9a3a',
    starter: false,
    bizName: (sei) => `${sei}ファーム`,
    siteWord: '農場', firstSiteWord: '農場',
    pitch: '畑と加工場で野菜と食品を作る。利益は薄いが景気に強く、飲食やホテルと組むと原価が下がる。',
    feel: '天候と組み合わせ',
    model: 'flow', onlyLoc: 'suburb',
    baseCustomers: 1000,              // 月の出荷ケース数の目安
    unitPrice: { low: 4200, mid: 5000, high: 7000 },
    cogs: { low: 0.36, mid: 0.35, high: 0.37 },
    staffPerSite: 4, wage: 200000, custPerStaff: 400,
    rentBase: 150000, openCost: 20000000,
    other: 100000,
    trafficPower: 0,                  // 立地は関係ない
    qualityDecay: 0.3,
    stages: [[1, '小さな農園'], [3, '地元の農業法人'], [8, '食品メーカー'], [20, '食の大手']],
    special: {
      name: 'ブランド野菜の開発', cost: 2000000, perSite: 300000, cooldown: 6,
      desc: '土づくりから見直して看板商品を作る。目利きが高いほど当たりやすい。当たると品質と単価が上がる。',
    },
    entry: { cash: 30000000, rep: {}, text: '会社の現金3000万円以上（郊外のみ）' },
  },
  media: {
    id: 'media', name: '出版・メディア', short: 'メディア', icon: '報', color: '#2c5282',
    starter: false,
    bizName: (sei) => `灯浦${sei}社`,
    siteWord: '媒体', firstSiteWord: '媒体',
    pitch: '雑誌・ウェブ・ローカル局。自社の宣伝が安く強くなり、炎上も小さくできる。ただし報道の筋を曲げると叩かれる。',
    feel: '読者と信用',
    model: 'stock', capBase: 12000, studentsPerStaff: 1200, startStudents: 500,
    baseStudents: 11000,              // 1媒体の読者・視聴者の目安
    unitPrice: { low: 600, mid: 900, high: 1400 },  // 1人あたりの月の売上（購読料＋広告）
    cogs: { low: 0.30, mid: 0.30, high: 0.32 },
    staffPerSite: 4, wage: 280000,
    rentBase: 300000, openCost: 50000000,
    other: 300000,
    trafficPower: 0.5,
    qualityDecay: 0.5,
    stages: [[1, '地方誌'], [3, 'メディアグループ'], [8, '大手メディア'], [20, '情報の帝国']],
    special: {
      name: '大型特集を組む', cost: 3000000, perSite: 800000, cooldown: 4,
      desc: '記者を総動員して特集を組む。読者が増え、自社グループ全体の知名度も上がる。スクープを掴むこともある。',
    },
    entry: { cash: 150000000, rep: { common: 10 }, text: '会社の現金1.5億円以上・庶民の評判+10以上' },
  },
  it: {
    id: 'it', name: 'ゲーム・IT', short: 'ゲーム', icon: '遊', color: '#0987a0',
    starter: false,
    bizName: (sei) => `${sei}インタラクティブ`,
    siteWord: 'スタジオ', firstSiteWord: 'スタジオ',
    pitch: '開発スタジオでゲームを作る。発売までは赤字。当たれば一本で十億を超え、外れればそれまで。',
    feel: '当たり外れ',
    model: 'project',
    devs: 12, wage: 380000, devMonths: 10,
    tiers: { mega: 200000000, hit: 25000000, ok: 6000000, flop: 1000000 }, // 発売月の売上
    tailDecay: 0.82,                  // 売上は毎月この割合に減る
    unitPrice: { low: 0.8, mid: 1.0, high: 1.3 },
    cogs: { low: 0.3, mid: 0.3, high: 0.3 }, // 販売手数料
    rentBase: 350000, openCost: 80000000,
    other: 500000,
    qualityDecay: 0.6,
    stages: [[1, 'インディースタジオ'], [3, 'ゲーム会社'], [6, '大手パブリッシャー'], [15, '世界のゲーム企業']],
    special: {
      name: '大型タイトルに賭ける', cost: 30000000, perSite: 10000000, cooldown: 12,
      desc: '宣伝と開発に大金を注ぎ込む。次に発売するゲームが当たりやすくなる。',
    },
    entry: { cash: 300000000, rep: { industry: 10 }, text: '会社の現金3億円以上・業界内の評判+10以上' },
  },
  talent: {
    id: 'talent', name: '芸能事務所', short: '芸能', icon: '星', color: '#d53f8c',
    starter: false,
    bizName: (sei) => `${sei}プロダクション`,
    siteWord: '事務所', firstSiteWord: '事務所',
    pitch: '原石を見つけて育てる。売れっ子が一人いれば事務所は安泰。スキャンダルひとつで全部が吹き飛ぶ。',
    feel: '原石と人気',
    model: 'talent',
    rosterPerSite: 4, talentSalary: 200000, feePerFame: 4500, // 月の稼ぎ ＝ 人気²×この値
    unitPrice: { low: 0.85, mid: 1.0, high: 1.2 },   // ギャラの交渉方針
    cogs: { low: 0.25, mid: 0.25, high: 0.27 },
    staffPerSite: 3, wage: 250000,
    rentBase: 250000, openCost: 30000000,
    other: 200000,
    qualityDecay: 0.5,
    stages: [[1, '小さな事務所'], [2, '人気事務所'], [4, '大手プロダクション'], [8, '芸能界の雄']],
    special: {
      name: 'オーディションを開く', cost: 3000000, perSite: 0, cooldown: 3,
      desc: '新人を1人迎える（事務所1つにつき4人まで）。目利きが高いほど大物の原石が見つかりやすい。',
    },
    entry: { cash: 80000000, rep: { common: 15 }, text: '会社の現金8000万円以上・庶民の評判+15以上' },
  },
  sports: {
    id: 'sports', name: 'スポーツチーム', short: 'プロ野球', icon: '球', color: '#2f855a',
    starter: false, single: true,
    bizName: () => '灯浦シーガルズ',
    siteWord: 'チーム', firstSiteWord: 'チーム',
    pitch: 'プロ野球球団を持つ。儲けは薄いが、町の誇りになる。優勝すれば名前は灯浦の歴史に残る。',
    feel: '町の誇り',
    model: 'team',
    baseFans: 40000,                  // シーズン中の月の観客の目安
    unitPrice: { low: 2500, mid: 3500, high: 5500 },  // 入場料＋グッズ
    cogs: { low: 0.2, mid: 0.2, high: 0.22 },
    payroll: { low: 70000000, mid: 120000000, high: 180000000 }, // 給与水準＝年俸総額（月割り）
    broadcast: 20000000,
    rentBase: 0, openCost: 1500000000,
    other: 25000000,
    qualityDecay: 0.8,
    stages: [[1, 'プロ球団']],
    special: {
      name: '大型補強（スター選手の獲得）', cost: 300000000, perSite: 0, cooldown: 12,
      desc: '他球団のスターを獲る。チームの強さが大きく上がり、観客も増える。',
    },
    entry: { cash: 2000000000, rep: { common: 25 }, text: '会社の現金20億円以上・庶民の評判+25以上' },
  },
};

// 新規参入のやり方
NA.ENTRY_METHODS = {
  scratch: { name: 'ゼロから始める', desc: '1拠点から自分で立ち上げる。安いが知名度はゼロから。' },
  acquire: { name: '既存の会社を買収する', desc: '割高だが、3拠点と客と知名度がついてくる。' },
  joint:   { name: '共同経営で始める', desc: '業界の顔役と組む。出資は半分で済むが、利益も半分。' },
};
