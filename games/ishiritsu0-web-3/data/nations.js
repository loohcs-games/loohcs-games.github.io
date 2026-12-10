// ===== 国データ =====
// 国は「中国の勢力」「ペルシアの勢力」のような、1つのまとまり（勢力）として持つ。
// 画面に出る国名（周・秦・漢…）は、時代によって data/dynasties.js で変わる。
//
// name     : 勢力の名前（国名が決まっていないときや、開始画面に出す）
// playable : true なら最初に選べる
// desc     : 国を選ぶ画面に出る説明
// start    : 現れたときの数値（econ=経済 tech=技術 army=軍事 stability=安定度 culture=文化 techs=最初から持つ技術）
// aiStyle  : AIの性格 expand(拡大) / trade(交易) / faith(布教) / defend(守り)
// home     : 本拠地（首都）。守りが強く、反乱しても離れない。
//            あとで生まれる国は、ふつうはここ（または dynasties.js の reviveIn の地域）に現れる。
//            省略すると、regions.js で最初にその国を持ち主にした地域が本拠地になる
var RK = window.RK = window.RK || {};
RK.DATA = RK.DATA || {};

RK.DATA.nations = [
  // ---- 選べる国 ----
  { id:'rome', name:'ローマの勢力', color:'#c0392b', playable:true, aiStyle:'expand',
    desc:'イタリア半島の小さな共和政国家（共和政ローマ）。地中海の中心にいて、まわりに無主の土地が多い。',
    start:{ econ:5, tech:2, army:3, stability:7, culture:2 } },
  { id:'han', name:'中国の勢力', color:'#d4a017', playable:true, aiStyle:'defend',
    // 紀元前500年の華北は周の春秋時代。秦の統一は前221年、漢の成立は前202年。
    desc:'人口の多い華北が本拠地。はじめは周（春秋時代）。豊かだが、北の草原と西の砂漠に囲まれている。',
    start:{ econ:22, tech:3, army:4, stability:6, culture:4 } },
  { id:'persia', name:'ペルシアの勢力', color:'#2e86c1', playable:true, aiStyle:'expand', home:'persia',
    // アケメネス朝。前525年にエジプトを征服しており、前500年ごろは最大級の帝国。
    desc:'アケメネス朝。エジプトからバクトリアまでを治める大帝国。広すぎてまとまりにくい。',
    start:{ econ:30, tech:3, army:8, stability:6, culture:4, techs:['iron', 'writing'] } },
  { id:'maurya', name:'インドの勢力', color:'#8e44ad', playable:true, aiStyle:'faith',
    // 前500年ごろのガンジス流域はマガダ国などが争う時代。マウリヤ朝の成立は前322年ごろ（要確認）。
    desc:'人口の多いガンジス流域が本拠地。はじめはマガダ国。南と西に豊かな無主地が広がる。',
    start:{ econ:22, tech:2, army:3, stability:6, culture:4 } },
  { id:'japan', name:'日本列島の勢力', color:'#e05a8a', playable:true, aiStyle:'defend',
    // 前500年ごろの日本列島は縄文時代の終わり〜弥生時代のはじめ（時期には諸説あり、要確認）。
    desc:'西日本の小さな勢力。人口は少ないが、海に守られて攻められにくい。',
    start:{ econ:1, tech:1, army:2, stability:7, culture:1 } },

  // ---- AIだけが動かす国（最初からいる） ----
  { id:'greek', name:'ギリシアの勢力', color:'#16a085', aiStyle:'trade',
    start:{ econ:5, tech:3, army:3, stability:6, culture:4, techs:['writing'] } },
  { id:'carthage', name:'カルタゴ', color:'#7d5a3c', aiStyle:'trade',
    start:{ econ:4, tech:2, army:3, stability:6, culture:2 } },
  { id:'scythia', name:'黒海北岸の勢力', color:'#a3a948', aiStyle:'expand',
    start:{ econ:2, tech:1, army:3, stability:6, culture:1, techs:['horse'] } },

  // ---- あとで生まれる国（data/dynasties.js の条件で現れる。反乱で独立することもある） ----
  { id:'arab', name:'アラブの勢力', color:'#27ae60', aiStyle:'faith', home:'arabia',
    start:{ econ:5, tech:6, army:7, stability:8, culture:5 } },
  { id:'mongol', name:'モンゴル高原の勢力', color:'#5d6d7e', aiStyle:'expand', home:'mongolia',
    start:{ econ:4, tech:6, army:8, stability:8, culture:1, techs:['iron', 'horse'] } },
  { id:'gaul', name:'ガリア・フランスの勢力', color:'#6c8a3a', aiStyle:'defend', home:'gallia',
    start:{ econ:4, tech:2, army:3, stability:6, culture:1 } },
  { id:'egypt_k', name:'エジプトの勢力', color:'#c9a227', aiStyle:'defend', home:'egypt',
    start:{ econ:6, tech:3, army:3, stability:6, culture:3 } },
  { id:'india_s', name:'南インドの勢力', color:'#b0603a', aiStyle:'trade', home:'deccan',
    start:{ econ:10, tech:3, army:3, stability:6, culture:3 } },
  { id:'byzantine', name:'ビザンツ帝国', color:'#9b59b6', aiStyle:'defend', home:'greece',
    start:{ econ:10, tech:5, army:5, stability:6, culture:5 } },
  { id:'german', name:'ドイツの勢力', color:'#566573', aiStyle:'expand', home:'germania',
    start:{ econ:5, tech:3, army:4, stability:6, culture:2 } },
  { id:'england', name:'イギリスの勢力', color:'#a93226', aiStyle:'trade', home:'britannia',
    start:{ econ:4, tech:3, army:3, stability:7, culture:2 } },
  { id:'spain', name:'イベリアの勢力', color:'#e67e22', aiStyle:'expand', home:'hispania',
    start:{ econ:4, tech:3, army:4, stability:6, culture:2 } },
  { id:'russia', name:'ロシアの勢力', color:'#1f618d', aiStyle:'expand', home:'rus',
    start:{ econ:3, tech:2, army:4, stability:6, culture:1 } },
  { id:'turk', name:'トルコ系の勢力', color:'#b03a2e', aiStyle:'expand', home:'anatolia',
    start:{ econ:5, tech:4, army:6, stability:7, culture:2, techs:['horse'] } },
  { id:'korea', name:'朝鮮半島の勢力', color:'#5dade2', aiStyle:'defend', home:'korea',
    start:{ econ:3, tech:2, army:3, stability:6, culture:2 } },
  { id:'manchu', name:'満州の勢力', color:'#7e5109', aiStyle:'expand', home:'manchuria',
    start:{ econ:3, tech:3, army:5, stability:7, culture:1, techs:['horse'] } },
  { id:'tibet', name:'チベットの勢力', color:'#ca6f1e', aiStyle:'defend', home:'tibet',
    start:{ econ:2, tech:2, army:3, stability:6, culture:2 } },
  { id:'khmer', name:'インドシナの勢力', color:'#45b39d', aiStyle:'defend', home:'indochina',
    start:{ econ:4, tech:2, army:3, stability:6, culture:2 } },
  { id:'island', name:'東南アジアの島々の勢力', color:'#f1948a', aiStyle:'trade', home:'nusantara',
    start:{ econ:4, tech:2, army:3, stability:6, culture:2 } },
  { id:'sahel', name:'西アフリカの勢力', color:'#b9770e', aiStyle:'trade', home:'sahel',
    start:{ econ:4, tech:2, army:3, stability:6, culture:2 } },
  { id:'ethiopia', name:'エチオピアの勢力', color:'#6e2c00', aiStyle:'defend', home:'nubia',
    start:{ econ:3, tech:2, army:3, stability:6, culture:2 } },
  { id:'maghreb', name:'マグリブの勢力', color:'#a2d9ce', aiStyle:'faith', home:'maghreb',
    start:{ econ:3, tech:3, army:4, stability:7, culture:2 } },
  { id:'swahili', name:'東アフリカの勢力', color:'#d98880', aiStyle:'trade', home:'east_africa',
    start:{ econ:3, tech:2, army:2, stability:6, culture:2 } },
  { id:'kongo', name:'中南部アフリカの勢力', color:'#7d6608', aiStyle:'defend', home:'south_africa',
    start:{ econ:3, tech:2, army:3, stability:6, culture:1 } },
  { id:'central', name:'中央アジアの勢力', color:'#af7ac5', aiStyle:'expand', home:'khorasan',
    start:{ econ:4, tech:3, army:5, stability:6, culture:2, techs:['horse'] } },
  { id:'meso', name:'メソアメリカの勢力', color:'#1e8449', aiStyle:'defend', home:'mesoamerica',
    start:{ econ:4, tech:2, army:3, stability:6, culture:3 } },
  { id:'andes', name:'南アメリカの勢力', color:'#f4d03f', aiStyle:'defend', home:'andes',
    start:{ econ:4, tech:2, army:3, stability:6, culture:2 } },
  { id:'usa', name:'アメリカの勢力', color:'#2874a6', aiStyle:'expand', home:'n_america',
    start:{ econ:8, tech:5, army:5, stability:8, culture:3 } },
  { id:'norse', name:'北欧の勢力', color:'#85c1e9', aiStyle:'expand', home:'scandinavia',
    start:{ econ:2, tech:3, army:4, stability:6, culture:1 } },
  { id:'australia', name:'オセアニアの勢力', color:'#dc7633', aiStyle:'trade', home:'oceania',
    start:{ econ:5, tech:5, army:3, stability:8, culture:3 } },

  // ---- その地域の独立のための勢力（独立運動が実を結ぶと、この勢力として独立する） ----
  { id:'levant_s', name:'シリアの勢力', color:'#c39bd3', aiStyle:'trade', home:'levant',
    start:{ econ:4, tech:3, army:3, stability:7, culture:3 } },
  { id:'mesopot_s', name:'メソポタミアの勢力', color:'#a04000', aiStyle:'defend', home:'mesopot',
    start:{ econ:5, tech:3, army:3, stability:7, culture:3 } },
  { id:'kazakh', name:'カザフ草原の勢力', color:'#76d7c4', aiStyle:'expand', home:'steppe_w',
    start:{ econ:2, tech:2, army:4, stability:7, culture:1, techs:['horse'] } },
  { id:'tarim_s', name:'タリム盆地の勢力', color:'#f0b27a', aiStyle:'trade', home:'tarim',
    start:{ econ:2, tech:2, army:2, stability:7, culture:2 } },
  { id:'south_china', name:'華南の勢力', color:'#f7dc6f', aiStyle:'defend', home:'china_s',
    start:{ econ:6, tech:3, army:3, stability:7, culture:3 } },
  { id:'emishi', name:'東日本の勢力', color:'#f5b7b1', aiStyle:'defend', home:'japan_e',
    start:{ econ:2, tech:2, army:2, stability:7, culture:1 } },
  { id:'indus_s', name:'インダスの勢力', color:'#117864', aiStyle:'defend', home:'indus',
    start:{ econ:5, tech:3, army:3, stability:7, culture:2 } },
  { id:'siberia_s', name:'シベリアの勢力', color:'#aab7b8', aiStyle:'defend', home:'siberia',
    start:{ econ:1, tech:1, army:2, stability:7, culture:1 } }
];
