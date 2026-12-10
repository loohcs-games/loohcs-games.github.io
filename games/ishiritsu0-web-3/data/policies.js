// ===== 国家方針 =====
// 一度選ぶと、毎ターン自動で効果が続く（行動ポイントは使わない）。
// 方針を別のものに変えたターンは、切り替えの混乱で安定度が下がる（config.js の policyChangeCost）。
//
// fx に書ける効果（どれも「毎ターン」）：
//   growth   : 人口の増えやすさに足す（0.03 なら 1ターンの伸びが +3%）
//   cap      : 人口の上限を何割増やすか（0.15 = +15%）
//   income   : 収入を何割増やすか
//   tradeBonus: 交易協定1つごとに、収入をさらに何割増やすか
//   army     : 軍事力に足す
//   armyEcon : 軍事力に「経済×この値」を足す
//   upkeepCut: 軍の維持費を何割安くするか
//   research : 研究1回のポイントを何割増やすか
//   techPassive: 研究しなくても毎ターン自動で進む研究ポイント
//   culture  : 文化に足す（経済の大きさに比例：経済×この値）
//   stability: 安定度に足す
//   rebel    : 反乱の起きやすさの倍率（0.5 なら半分）
var RK = window.RK = window.RK || {};
RK.DATA = RK.DATA || {};

RK.DATA.policies = [
  { id:'farming', name:'農業重視', icon:'🌾', desc:'人口が増えやすくなり、上限も上がる。',
    fx:{ growth:0.03, cap:0.15 } },
  { id:'trade', name:'交易重視', icon:'⚖', desc:'収入+15%。交易協定1つごとにさらに+5%。',
    fx:{ income:0.15, tradeBonus:0.05 } },
  { id:'military', name:'軍備拡張', icon:'⚔', desc:'毎ターン軍事力が経済の5%ぶん増え、軍の維持費が2割安くなる。安定度が少し下がる。',
    fx:{ armyEcon:0.05, upkeepCut:0.2, stability:-0.1 } },
  { id:'science', name:'技術振興', icon:'⚙', desc:'研究1回のポイント+35%。毎ターン自動でも研究が少し進む。',
    fx:{ research:0.35, techPassive:1.0 } },
  { id:'faith', name:'思想の布教', icon:'✦', desc:'文化が大きく伸び、安定度も少し上がる。',
    fx:{ culture:0.02, stability:0.1 } },
  { id:'order', name:'国内安定', icon:'⛨', desc:'安定度+0.3、反乱が起きにくくなる（半分）。',
    fx:{ stability:0.3, rebel:0.5 } }
];

// 方針の枠の数：持っている技術の数で増える
RK.DATA.policySlots = [
  { techs:0,  slots:2 },
  { techs:6,  slots:3 },   // 技術6つ（だいたい古典の時代）で3つ
  { techs:14, slots:4 }    // 技術14こ（だいたい近世）で4つ
];

// AIの性格ごとの、方針を選ぶ順番
RK.DATA.aiPolicies = {
  expand: ['military', 'farming', 'order', 'science'],
  trade:  ['trade', 'science', 'farming', 'order'],
  faith:  ['faith', 'order', 'science', 'farming'],
  defend: ['farming', 'order', 'military', 'science']
};
