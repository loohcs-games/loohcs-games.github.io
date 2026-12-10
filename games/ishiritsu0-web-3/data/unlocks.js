// ===== 技術でアンロックされるもの =====
// どの技術で何が使えるようになるかは、data/techs.js の各技術の unlocks:['aqueduct', ...] に書く。
// ここには、アンロックされるものの中身（名前・絵文字・説明・数値）を書く。
//
// ◆共通
//   kind : building（建物）/ action（行動）/ policy（国家方針）/ wonder（偉業：世界で1回だけ）/ effect（持っているだけで効く効果）
//   name : 画面に出る名前     icon : 絵文字     desc : 説明（技術ツリーと、手に入れたときのお知らせに出る）
//
// ◆building（地域ごとに建てる。国庫のお金 ＋ 行動ポイント1。値段 ＝ price ×（いまのレベル＋1）×（1 ＋ 開発度の分））
//   max : いちばん高いレベル     price : レベル1の値段
//   fx  : レベル1ごとの効果。書けるもの：
//         cap      その地域の人口の上限 +割合        income   その地域の収入 +割合
//         research 国全体の研究ポイント +割合（researchMax まで）
//         spread   軍の薄まりを減らす（全部の地域にあると、config.js の spreadExp からこの数を引く。地域の割合に比例）
//   ※同じ種類の効果なら、新しい建物をここに書き足すだけで使える（プログラムを直さなくてよい）
//
// ◆effect（その技術を持っている国にずっと効く）。fx に書けるもの：
//   spread   軍の薄まりを減らす（spreadExp からこの数を引く）   plague  疫病の被害の倍率（0.5 で半分）
//   research 研究ポイント +割合     income  収入 +割合
//   deter    核抑止：AIは、この国の地域を勝率がこの値以上のときしか攻めず、この国に宣戦しにくい
//   intelAll 1 なら、すべての国に「諜報」をしているのと同じ（人工衛星）
//
// ◆action・policy・wonder は、動きをプログラム（src/unlock-actions.js・src/unlocks.js）で作ってある。ここでは数値だけ変えられる。
//   新しい種類の行動を足すときは、プログラムも直す必要がある（README の「アンロック」）。
var RK = window.RK = window.RK || {};
RK.DATA = RK.DATA || {};

RK.DATA.unlocks = {
  // ---- 建物 ----
  aqueduct: { kind:'building', name:'用水路', icon:'🚰', max:3, price:8, fx:{ cap:0.08 },
    desc:'この地域の人口の上限 +8%（レベル1ごと）。' },
  road: { kind:'building', name:'道路', icon:'🛣', max:1, price:5, fx:{ spread:0.1 },
    desc:'軍の薄まりが減る（道路のある地域の割合に比例。全部の地域にあると、20地域の国で 0.42倍→0.50倍）。' },
  university: { kind:'building', name:'大学', icon:'🏛', max:2, price:20, fx:{ research:0.08 }, researchMax:0.4,
    desc:'研究ポイント +8%（レベル1ごと。国全体で最大 +40%。学校とは別に数える）。' },
  nuclear_plant: { kind:'building', name:'原子力発電所', icon:'⚛', max:1, price:60, fx:{ income:0.5 },
    desc:'この地域の収入 +50%。' },

  // ---- 行動 ----
  colonize: { kind:'action', name:'植民', icon:'⛵', ap:1, priceBase:5, pricePop:0.02,
    desc:'海の道でつながった無主の地域を、戦わずに自国にする（行動1・お金 5＋人口×0.02）。' },
  loan: { kind:'action', name:'借金', icon:'🏦', ap:0, amount:0.3, years:50, interest:0.2, failStab:1.5, extendYears:25,
    desc:'経済×0.3 のお金を前借りする（行動ポイントは使わない。借りられるのは1つずつ）。50年後に2割の利子をつけて自動で返す。返せないと安定度 −1.5、残りは25年先に持ちこす。' },
  airstrike: { kind:'action', name:'空爆', icon:'✈', ap:1, range:3, atk:0.8, fighters:1,
    desc:'自国から3歩以内なら、となりでない地域にも攻めこめる（戦闘機が1部隊以上いるとき）。都市・城壁の守りが効かない。遠いので攻める力 ×0.8。' },
  spy: { kind:'action', name:'諜報', icon:'🔍', ap:1, priceEcon:0.02, priceMin:3, years:50,
    desc:'相手の国の兵器の内訳・国庫・将軍・次に攻めてきそうな地域と、勝率の内訳のくわしい中身が、50年のあいだ見えるようになる（行動1・お金 経済×0.02）。' },

  // ---- 国家方針 ----
  reformation: { kind:'policy', name:'宗教改革', icon:'✝', fx:{ cultureMult:1.5, thinkerMult:1.5, religionUnrest:0.5 },
    desc:'思想が広がりやすくなる：文化の伸び ×1.5、思想家の効き目 ×1.5、宗教のちがいによる独立の気運が半分。' },

  // ---- 偉業 ----
  moon: { kind:'wonder', name:'月面着陸', icon:'🌕', ap:2, priceEcon:0.05, culture:50, cultureShare:0.3, stability:1, rep:10,
    desc:'世界で最初の1国だけができる偉業（行動2・お金 経済×0.05）。文化 +50（さらに今の文化の3割）、安定度 +1、評判 +10。' },

  // ---- 持っているだけで効く効果 ----
  railway_fx: { kind:'effect', name:'鉄道網', icon:'🚂', fx:{ spread:0.2 },
    desc:'軍の薄まりが大きく減る（20地域の国で 0.42倍→0.59倍）。' },
  medicine_fx: { kind:'effect', name:'近代医学', icon:'💉', fx:{ plague:0.5 },
    desc:'疫病で減る人口が半分になる。' },
  deterrence: { kind:'effect', name:'核抑止', icon:'☢', fx:{ deter:0.9 },
    desc:'AIは、勝率90%以上でないとこの国の地域を攻めず、この国に宣戦しにくくなる（核で攻撃する機能はない）。' },
  satellite: { kind:'effect', name:'人工衛星', icon:'🛰', fx:{ intelAll:1 },
    desc:'すべての国に「諜報」をしているのと同じように、くわしい数値が見える。' },
  ai_fx: { kind:'effect', name:'人工知能の活用', icon:'🤖', fx:{ research:0.3, income:0.2 },
    desc:'研究ポイント +30%、収入 +20%。' }
};
