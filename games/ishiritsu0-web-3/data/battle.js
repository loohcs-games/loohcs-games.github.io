// ===== 戦闘のバランス（src/battle.js が使う） =====
// 勝率は「攻める力 ÷ 守る力」（＝力の比）で決まる。表示された勝率が、そのまま本当に地域を取れる確率になる。
//   ・力の比が 1（兵力・兵器・士気が同じで、城壁・本拠地・地形などの守りの得がない）なら equalChance
//   ・力の比が 2 なら doubleChance。そのあいだと外側は、なめらかにつながる（ロジスティック曲線）
//   ・どんな戦いでも minChance 〜 maxChance の中に収める（絶対はない）
// 調整：前は運の幅が±20%しかなく、力の比 0.67 以下は必ず負け、1.5 以上は必ず勝ちだった。
//       また本拠地 ×2.2、城壁・都市に上限がなく、守る側が強すぎた。
var RK = window.RK = window.RK || {};
RK.DATA = RK.DATA || {};

RK.DATA.battle = {
  // ---- 勝率の曲線 ----
  equalChance: 0.40,    // 力が同じときの、攻める側の勝率
  doubleChance: 0.75,   // 攻める側の力が2倍のときの勝率
  minChance: 0.05,      // 勝率の下限
  maxChance: 0.95,      // 勝率の上限

  // ---- 兵器 ----
  // 攻めるときは「攻撃力×0.52＋防御力×0.48」、守るときは「攻撃力×0.48＋防御力×0.52」を兵器の強さにする
  // （同じ兵器どうしなら、ほぼ互角。攻撃向きの兵器（騎兵・戦車）は攻めるとき、守り向きの兵器（歩兵）は守るときに少し強い）
  atkWeight: 0.52,

  // ---- 技術の差 ----
  // 両国の「技術の時代」（持っている技術でいちばん新しい時代。data/techs.js の era）の差1つにつき、力の比に techPerEra をかける。
  // 兵器の差（「兵器」の行）とは別にかかる（訓練・補給・戦術のちがい）。どれだけ差があっても techCap 倍まで
  // 調整：はじめ 1.3・上限2.0 にしたが、AIの実際の兵器の混ざり方では、差1で56〜61%にしかならなかった（目安70%）。
  //       1.6 で差1が約70%、兵器が同じなら 差1 66%・差2 83%・差3 88%
  techPerEra: 1.6,
  techCap: 3.0,

  // ---- 守る側のボーナス ----
  capitalMult: 1.3,     // 本拠地（首都）の守り。調整：前は2.2
  cityFort: 0.08,       // 都市レベル1ごとの守り（町の壁など）。調整：前は0.15
  wallFort: 0.2,        // 城壁レベル1ごとの守り。調整：前は0.25
  fortCap: 0.6,         // 都市と城壁を合わせた守りの上限（+60%）。どれだけ建てても、絶対に落ちない地域はできない
  siegePower: 4,        // 攻城兵器・大砲など（weapons.js の siege:true）の割合 × この数 だけ、都市と城壁の守りを減らせる
  siegeMax: 0.75,       // 減らせるのは最大で75%まで
  militiaK: 0.06,       // 住民の守り ＝ この数 × √人口（万人）。軍がほとんどいない国や無主の地域で効く。人口が多いほど強いが頭打ちになる。調整：前は 人口÷250
  neutralBase: 1,       // 無主の地域の守り ＝ これ ＋ 住民の守り × neutralMilitia
  neutralMilitia: 4,
  allyHelp: 0.3,        // 守る側の同盟国は、守りの力の3割で助けに来る

  // ---- 地形（守る側の守りの倍率）。地域ごとの地形は下の regionTerrain ----
  terrain: {
    plains:   { name:'平地',     def:1.0 },
    hills:    { name:'丘陵',     def:1.1 },
    forest:   { name:'森',       def:1.1 },
    desert:   { name:'砂漠',     def:1.15 },
    jungle:   { name:'密林',     def:1.15 },
    cold:     { name:'寒冷地',   def:1.15 },
    mountain: { name:'山岳',     def:1.25 }
  },
  // 地域の地形（書いていない地域は平地）。大きな地域を1つの地形で表しているので、目安です（要確認）
  regionTerrain: {
    tibet:'mountain', persia:'mountain', khorasan:'mountain', andes:'mountain', japan_w:'hills', japan_e:'hills',
    anatolia:'hills', greece:'hills', italia:'hills', korea:'hills', britannia:'hills', hispania:'hills',
    germania:'forest', rus:'forest', gallia:'forest',
    arabia:'desert', sahel:'desert', maghreb:'desert', tarim:'desert', mongolia:'desert', africa:'desert',
    indochina:'jungle', nusantara:'jungle', south_africa:'jungle', mesoamerica:'jungle',
    siberia:'cold', scandinavia:'cold', manchuria:'cold'
  },

  // ---- 結果（5段階） ----
  // 攻める側が勝つ確率は、表示された勝率そのもの。勝ったときは、運が良いほど「大勝」、ぎりぎりなら「辛勝」。
  // 負けたときは、惜しいほど「引き分け」、ひどいほど「大敗」。下の share はそれぞれの起きやすさ（勝ち・負けの中での割合）
  // capture=地域を取る  atkLoss=攻めた側の軍事力の減り方  defLoss=守った側の減り方  popLoss=地域の人口の減り方
  // stab=攻めた側の安定度  cityLoss=都市レベルの減り方（割合）
  outcomes: {
    bigwin:  { name:'大勝',     icon:'🏆', capture:true,  share:0.5,  atkLoss:0.08, defLoss:0.25, popLoss:0.08, stab:0.3,  cityLoss:0.25 },
    win:     { name:'辛勝',     icon:'⚔', capture:true,  share:0.5,  atkLoss:0.22, defLoss:0.18, popLoss:0.15, stab:0,    cityLoss:0.5 },
    draw:    { name:'引き分け', icon:'🤝', capture:false, share:0.3,  atkLoss:0.15, defLoss:0.15, popLoss:0.05, stab:-0.2, cityLoss:0 },
    retreat: { name:'撤退',     icon:'↩', capture:false, share:0.45, atkLoss:0.2,  defLoss:0.07, popLoss:0.02, stab:-0.3, cityLoss:0 },
    rout:    { name:'大敗',     icon:'💀', capture:false, share:0.25, atkLoss:0.4,  defLoss:0.04, popLoss:0,    stab:-1,   cityLoss:0 }
  },

  // ---- 番狂わせ（勝率がこれ以下で勝ったとき） ----
  upsetChance: 0.30,
  upsetMorale: 0.15,    // 士気（戦う力の倍率）にこれだけ足す
  upsetYears: 50,       // その効き目が続く年数
  upsetStab: 1,         // 安定度
  upsetRep: 5,          // 評判

  // ---- 戦いの中の出来事（天候・奇策など） ----
  // eventChance の確率で、下のどれか1つが起きる（weight の重みで選ぶ。sea:true は海や海峡をこえる戦いだけ）
  // mult：力の比にかける数（1より小さいと攻める側に不利）
  eventChance: 0.12,
  events: [
    { id:'storm',     icon:'🌊', name:'嵐',             weight:3, sea:true, mult:0.55, text:'嵐で攻める側の船が沈み、多くの兵が海に消えた。' },
    { id:'fog',       icon:'🌫', name:'濃い霧',         weight:2, mult:1.25, text:'濃い霧にまぎれて、攻める側が守りのすきをついた。' },
    { id:'rain',      icon:'🌧', name:'大雨',           weight:2, mult:0.85, text:'大雨で道がぬかるみ、攻める側の足が止まった。' },
    { id:'camp',      icon:'🤒', name:'陣中の疫病',     weight:1, mult:0.75, text:'攻める側の陣で疫病が広がり、兵が倒れた。' },
    { id:'stratagem', icon:'🧠', name:'奇策',           weight:2, mult:1.3,  text:'攻める側の指揮官の奇策が当たった。' },
    { id:'defect',    icon:'🏳', name:'寝返り',         weight:1, mult:1.4,  text:'守る側の一部の部隊が寝返った。' },
    { id:'last',      icon:'🔥', name:'決死の抵抗',     weight:2, mult:0.8,  text:'守る側が決死の覚悟で抵抗した。' }
  ],

  // ---- AI ----
  aiMinChance: 0.65     // AIは、勝率がこれ以上のときだけ攻める。調整：前は「力の比1.25以上」（そのころの勝率で94%以上）
};
