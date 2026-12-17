// ============================================================
// 成り上がり一代記 — 数値バランスの設定（ここだけ触れば調整できる）
// ============================================================
window.NA = window.NA || {};

NA.CONFIG = {
  VERSION: 1,
  START_YEAR: 2000,
  START_MONTH: 4,          // 4月スタート
  START_AGE: 22,

  // ---- 開始資金 ----
  START_COMPANY_CASH: 1000000,   // 元手100万円（会社）
  START_PERSONAL_CASH: 150000,   // 手元の貯金
  START_SALARY: 150000,          // 役員報酬（月）
  SALARY_OPTIONS: [0, 100000, 150000, 200000, 300000, 500000, 1000000, 3000000, 10000000, 30000000, 100000000],

  // ---- 生活 ----
  LIVING_BASE: 70000,            // 食費などの基本生活費（月）
  LIVING_PER_HOME_GRADE: 0.6,    // 住まいのグレードが上がるたびに生活費が増える倍率（1 + grade*x）

  // ---- 税 ----
  CORP_TAX: 0.25,                // 月次の黒字にかかる法人税
  DIVIDEND_TAX: 0.2,             // 会社→個人の臨時配当にかかる税
  INCOME_TAX_BRACKETS: [         // 役員報酬にかかる所得税（月額ベースの簡易）
    { upTo: 500000, rate: 0.10 },
    { upTo: 5000000, rate: 0.30 },
    { upTo: Infinity, rate: 0.45 },
  ],
  INHERITANCE_FREE: 300000000,   // 相続税の基礎控除
  INHERITANCE_RATE: 0.5,

  // ---- 立地（家賃・客数・出店費の倍率） ----
  LOCATIONS: {
    suburb:      { name: '郊外',   area: 'みどり野',     rent: 0.5, traffic: 0.7, open: 0.8 },
    residential: { name: '住宅街', area: '桜台',         rent: 1.0, traffic: 1.0, open: 1.0 },
    station:     { name: '駅前',   area: '灯浦駅前通り', rent: 2.2, traffic: 1.6, open: 1.5 },
    downtown:    { name: '都心',   area: '錦町',         rent: 4.0, traffic: 2.2, open: 2.4 },
  },
  SAME_LOCATION_DECAY: 0.07,     // 同じ立地に出すほど客を食い合う（n店目は 1/(1+(n-1)×この値)）
  CITY_SATURATION: 0.004,        // 拠点総数による全体の頭打ち

  // ---- 価格帯 ----
  PRICE_ATTRACT: { low: 1.25, mid: 1.0, high: 0.68 },
  WAGE_MULT: { low: 0.8, mid: 1.0, high: 1.3 },
  WAGE_MORALE: { low: 38, mid: 60, high: 82 },

  // ---- 投資・広告 ----
  QUALITY_INVEST: [   // 品質投資（拠点数あたりの費用、上がり幅）
    { label: '小', perSite: 300000, gain: 3 },
    { label: '中', perSite: 900000, gain: 7 },
    { label: '大', perSite: 2500000, gain: 13 },
  ],
  AD_SPEND: [
    { label: '小', perSite: 150000, gain: 5 },
    { label: '中', perSite: 450000, gain: 11 },
    { label: '大', perSite: 1200000, gain: 19 },
  ],
  QUALITY_DECAY: 0.5,     // 視察しない月の品質の目減り
  AWARE_DECAY: 1.2,       // 知名度の目減り
  INSPECT_QUALITY: 1.0,   // 視察したときの品質アップ（品質が高いほど効きが落ちる）
  INSPECT_MORALE: 4,

  // ---- 借入 ----
  SHORT_LOAN_RATE: 0.02,     // 高金利の短期借入（月2%）
  BANK_LOAN_RATE: 0.006,     // 通常融資（月0.6%）
  FRIEND_LOAN_COOLDOWN: 60,  // 知人に頭を下げられる間隔（月）

  BANK_LOAN_LIMIT: 0.65,      // 通常融資の上限（会社の価値×この値）
  FIRST_SITE: { labor: 0.5, rent: 0.5, traffic: 0.75 }, // 最初の小さな拠点（屋台など）

  // ---- 景気 ----
  ECON_CYCLE_MIN: 36, ECON_CYCLE_MAX: 84, // 好況/不況の切り替わり（月）
  ECON_EFFECT: { low: -0.06, mid: 0.08, high: 0.25 }, // 景気が+1のときの客数変化

  // ---- 人生 ----
  RETIRE_MIN_AGE: 60,
  MAX_AGE: 92,
  HEALTH_AGE_START: 40,
  HEALTH_AGE_RATE: 0.016,     // (年齢-40)×この値 が月の健康減少
  STRESS_CAPACITY_BASE: 6,    // これを超える仕事量でストレスがたまる

  // ---- 評判・世間の目 ----
  REP_DRIFT: 0.04,            // 評判が毎月0へ戻る割合
  ATTENTION_DECAY: 0.6,

  // ---- イベント ----
  EVENTS_EXTRA_CHANCE: [0.4, 0.12], // 2件目、3件目が起きる確率

  // ---- 破産 ----
  BANKRUPT_RESTART_CASH: 300000,
};
