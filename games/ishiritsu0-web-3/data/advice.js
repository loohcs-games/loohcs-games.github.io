// ===== アドバイス（毎ターン、国の状態を見て1〜2行出す） =====
// 上から順に調べ、when の条件をすべて満たしたものの中から、priority（優先度）が高い順に2つまで出す。
//
// ◆条件に使える数値（左の名前に '>=3' や '<=0.25' のように書く）
//   econ        経済             army        軍事力            stability  安定度
//   culture     文化             regions     地域の数          techs      持っている技術の数
//   upkeep      兵器の維持費が税の収入の何割か（1 なら 100%。こえると国庫が減る）
//   goldTurns   国庫のお金が、税の収入（25年分）の何倍あるか
//   armyRank    自国の戦う力が世界で何位か（1が最強）
//   threats     自国の1.5倍以上強い、となりの国の数（宣戦してくるかもしれない国）
//   wars        戦争中の相手の数
//   trades      交易協定の数        allies   同盟の数
//   freeSlots   空いている国家方針の枠の数
//   fullRegions 人口が上限に近い自国の地域の数
//   techGap     世界の国の技術の数の平均 − 自国の技術の数（プラスなら遅れている）
//   targets     いま侵攻できる地域の数     winTargets  そのうち勝てる確率が70%以上の地域の数
//   turn        ターン数
//   allyDanger  関係が悪くなっている（allyWarn より低い）同盟国の数    rep  自国の評判
//   unrestRegions 独立の気運が50以上の自国の地域の数（{unrestNames} で名前）
// ◆text の中の {upkeep} {threatName} などは、その時の値に置きかわる
var RK = window.RK = window.RK || {};
RK.DATA = RK.DATA || {};

RK.DATA.advice = [
  { id:'slots', priority:90, when:{ freeSlots:'>=1' },
    text:'国家方針の枠が {freeSlots} つ空いています。右の「国家方針」で選ぶと、行動ポイントを使わずに毎ターン効果が続きます。' },
  { id:'upkeep_crisis', priority:85, when:{ upkeep:'>=1' },
    text:'兵器の維持費が税の収入の {upkeepPct}% で、国庫が減っています。空になると兵が逃げ、安定度も下がります。税率を上げる・市場をつくる・兵を増やすのを控える、などをしましょう。' },
  { id:'gold_rich', priority:32, when:{ goldTurns:'>=3' },
    text:'国庫にお金がたまっています（税の収入の約 {goldTurns} 倍）。右の「国庫と軍隊」で兵器を買う・地域カードで市場や学校をつくる・研究に投資する、などに使えます。' },
  { id:'rebel', priority:80, when:{ stability:'<=3' },
    text:'安定度が {stability} まで下がっています。2以下になると反乱が起きます。方針「国内安定」や、戦争を終わらせる（和平）と持ち直します。' },
  { id:'unrest', priority:82, when:{ unrestRegions:'>=1' },
    text:'{unrestNames} で独立運動が強まっています（地図の✊）。地域カードの「🛡 軍を置く」「🎁 なだめる」で気運を下げましょう。100になると独立します。' },
  { id:'ally_danger', priority:78, when:{ allyDanger:'>=1' },
    text:'同盟国の {dangerName} との関係が悪くなっています。裏切られるかもしれません。交易協定や共同侵攻、要請を受けることで関係を良くしましょう。' },
  { id:'low_rep', priority:60, when:{ rep:'<=35' },
    text:'評判が {rep} まで下がっていて、同盟や交易を断られやすくなっています。しばらく約束を守れば、少しずつ戻ります。' },
  { id:'threat', priority:75, when:{ threats:'>=1' },
    text:'となりの {threatName} はあなたの1.5倍以上強く、宣戦してくるかもしれません。軍を増やすか、交易協定・同盟を結ぶと攻められにくくなります。' },
  { id:'war_weak', priority:70, when:{ wars:'>=1', armyRank:'>=4' },
    text:'戦争中ですが、あなたの戦う力は世界 {armyRank} 位です。首都の守りを固めるか、和平を考えましょう。' },
  { id:'easy_targets', priority:55, when:{ winTargets:'>=1', upkeep:'<=0.8' },
    text:'勝てる確率が70%以上で攻められる地域が {winTargets} つあります（地図の黄色い点線）。右の「⚔ 侵攻する」で狙えます。' },
  { id:'army_low', priority:50, when:{ army:'<=5', turn:'>=3' },
    text:'軍事力がとても低く、すぐに攻め込まれてしまいます。「兵を集める」か、「国庫と軍隊」で兵器を買っておきましょう。' },
  { id:'tech_behind', priority:45, when:{ techGap:'>=3' },
    text:'技術が世界の平均より {techGap} つ遅れています。方針「技術振興」や「研究する」を増やしましょう。ほかの国が持つ技術は安く研究できます。' },
  { id:'full_pop', priority:40, when:{ fullRegions:'>=1' },
    text:'人口が上限に近い地域が {fullRegions} つあります。「農業を広げる」か方針「農業重視」で上限を上げると、経済も伸びます。' },
  { id:'no_trade', priority:35, when:{ trades:'<=0', turn:'>=2' },
    text:'まだ交易協定がありません。交易は収入+10%で、相手から攻められにくくもなります。右の「外交」で結べます。' },
  { id:'rich_army', priority:30, when:{ upkeep:'<=0.3', econ:'>=40', wars:'>=1' },
    text:'兵器の維持費は税の収入の {upkeepPct}% だけです。戦争中なら「兵を集める」（1回で {recruit} 部隊）や、「国庫と軍隊」で強い兵器を買いましょう。' },
  { id:'culture_low', priority:20, when:{ culture:'<=5', stability:'<=5' },
    text:'文化が低く、国がまとまりにくくなっています。方針「思想の布教」で文化を伸ばすと、安定度が上がり反乱も起きにくくなります。' },
  { id:'good', priority:1, when:{},
    text:'国の状態は落ち着いています。研究・農業・都市で国を育てつつ、まわりの国の強さ（右の「戦争の状況」）に気をつけましょう。' }
];
