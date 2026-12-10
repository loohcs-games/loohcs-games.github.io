// ===== 技術ツリー =====
// id       : 他から呼ぶ名前
// era      : 時代の番号（1=古代 2=古典 3=中世 4=近世 5=産業革命 6=現代 7=情報化）
// cost     : 研究に必要なポイント（行動1回で 1+経済÷40 ポイント進む）
// requires : 先に必要な技術のid
// mod      : 持っている間ずっと効く効果
//            income=収入+割合 growth=人口の増えやすさ(足し算)
//            ※軍事の技術（鉄器・騎兵・銃など）は、持つだけでは強くならない。data/weapons.js の兵器を作れるようになる
// dev      : 「開発度」をどれだけ上げるか（全部の技術の合計がちょうど1）。開発度が上がると、地域の人口の上限と増えやすさが上がる。
//            農業・工業・医学の技術ほど大きい（src/population.js）
// gain     : 手に入れた瞬間に1回だけ足される数値（army, culture, stability, tech）
// unlocks  : 手に入れると使えるようになるもの（建物・行動・方針・偉業・効果）。中身は data/unlocks.js に書く
// histYear : 史実でだいたいこの年ごろ（年表の「史実との比較」に使う。マイナスは紀元前）
// ※「要確認」は年代や場所に自信がないもの。確かめて直してください。
var RK = window.RK = window.RK || {};
RK.DATA = RK.DATA || {};

RK.DATA.eras = { 1:'古代', 2:'古典', 3:'中世', 4:'近世', 5:'産業革命', 6:'現代', 7:'情報化' };

RK.DATA.techs = [
  // ---- 1 古代 ----
  { id:'iron', name:'鉄器', era:1, cost:3, requires:[], mod:{}, dev:0.01, gain:{},
    histYear:-1200, histNote:'西アジアで広まる。中国では前6世紀ごろから（要確認）' },
  { id:'writing', name:'文字', era:1, cost:3, requires:[], mod:{ income:0.05 }, dev:0.01, gain:{ culture:1 },
    histYear:-3200, histNote:'メソポタミアやエジプトで成立（要確認）' },
  { id:'irrigation', name:'灌漑', era:1, cost:3, requires:[], mod:{}, dev:0.03, gain:{},
    unlocks:['aqueduct'],
    histYear:-5000, histNote:'メソポタミアなどで早くから行われた（要確認）' },
  { id:'coinage', name:'貨幣', era:1, cost:4, requires:['writing'], mod:{ income:0.10 }, dev:0.01, gain:{},
    histYear:-600, histNote:'リュディア王国で金属の鋳造貨幣が使われた（要確認）' },
  // ---- 2 古典 ----
  { id:'law', name:'成文法', era:2, cost:5, requires:['writing'], mod:{}, dev:0.01, gain:{ stability:1 },
    histYear:-450, histNote:'ローマの十二表法（前451〜450年ごろ）' },
  { id:'engineering', name:'土木技術', era:2, cost:5, requires:['iron'], mod:{ income:0.05,  }, dev:0.02, gain:{},
    unlocks:['road'],
    histYear:-312, histNote:'ローマのアッピア街道の着工（前312年）' },
  { id:'paper', name:'製紙', era:2, cost:5, requires:['writing'], mod:{ income:0.05 }, dev:0.01, gain:{ culture:1 },
    histYear:105, histNote:'中国で蔡倫が改良して広めたとされる（要確認）' },
  // ---- 3 中世 ----
  { id:'horse', name:'馬具と騎兵', era:3, cost:6, requires:['iron'], mod:{}, gain:{},
    histYear:400, histNote:'あぶみが広まっていく時期（要確認）' },
  { id:'compass', name:'羅針盤', era:3, cost:7, requires:['iron'], mod:{ income:0.05 }, dev:0.01, gain:{},
    histYear:1100, histNote:'中国で航海に使われはじめた（要確認）' },
  { id:'gunpowder', name:'火薬', era:3, cost:7, requires:['iron'], mod:{}, gain:{},
    histYear:900, histNote:'唐の末〜宋のころ、中国で（要確認）' },
  { id:'printing', name:'印刷術', era:3, cost:7, requires:['paper'], mod:{ income:0.05 }, dev:0.02, gain:{ culture:2 },
    unlocks:['reformation'],
    histYear:1450, histNote:'グーテンベルクの活版印刷（1440年代）' },
  { id:'banking', name:'銀行と信用', era:3, cost:8, requires:['coinage'], mod:{ income:0.15 }, dev:0.02, gain:{},
    unlocks:['loan'],
    histYear:1397, histNote:'メディチ銀行の創業（1397年）' },
  // ---- 4 近世 ----
  { id:'navigation', name:'大航海の航海術', era:4, cost:9, requires:['compass'], mod:{ income:0.10 }, dev:0.02, gain:{},
    unlocks:['colonize'],
    histYear:1450, histNote:'ポルトガルの航海（15世紀）' },
  { id:'firearms', name:'銃', era:4, cost:9, requires:['gunpowder'], mod:{}, gain:{},
    histYear:1450, histNote:'ヨーロッパや中国で火縄銃が広まる（要確認）' },
  { id:'science', name:'科学的方法', era:4, cost:10, requires:['printing'], mod:{ income:0.05 }, dev:0.03, gain:{ tech:2 },
    unlocks:['university'],
    histYear:1600, histNote:'科学革命（16〜17世紀）' },
  // ---- 5 産業革命 ----
  { id:'steam', name:'蒸気機関', era:5, cost:12, requires:['science'], mod:{ income:0.15 }, dev:0.08, gain:{},
    histYear:1769, histNote:'ワットの蒸気機関の特許（1769年）' },
  { id:'factory', name:'工場制工業', era:5, cost:12, requires:['steam','banking'], mod:{ income:0.25 }, dev:0.06, gain:{},
    histYear:1771, histNote:'イギリスで水力紡績工場（要確認）' },
  { id:'railway', name:'鉄道', era:5, cost:13, requires:['steam'], mod:{ income:0.10,  }, dev:0.06, gain:{},
    unlocks:['railway_fx'],
    histYear:1825, histNote:'ストックトン〜ダーリントン鉄道（1825年）' },
  { id:'electricity', name:'電気', era:5, cost:14, requires:['steam'], mod:{ income:0.15 }, dev:0.05, gain:{ tech:2 },
    histYear:1831, histNote:'ファラデーの電磁誘導の発見（1831年）' },
  { id:'medicine', name:'近代医学', era:5, cost:12, requires:['science'], mod:{ growth:0.01 }, dev:0.11, gain:{ stability:0.5 },
    unlocks:['medicine_fx'],
    histYear:1796, histNote:'ジェンナーの種痘（1796年）' },
  // ---- 6 現代 ----
  { id:'engine', name:'内燃機関', era:6, cost:16, requires:['electricity'], mod:{ income:0.10,  }, dev:0.04, gain:{},
    histYear:1876, histNote:'オットーのエンジン（1876年ごろ）' },
  { id:'aviation', name:'飛行機', era:6, cost:18, requires:['engine'], mod:{}, gain:{},
    unlocks:['airstrike'],
    histYear:1903, histNote:'ライト兄弟の初飛行（1903年）' },
  { id:'computer', name:'コンピューター', era:6, cost:22, requires:['electricity'], mod:{ income:0.30 }, dev:0.03, gain:{ tech:3 },
    unlocks:['spy'],
    histYear:1946, histNote:'ENIACの完成（1946年）' },
  // ---- 6 現代（つづき）----
  { id:'antibiotics', name:'抗生物質', era:6, cost:16, requires:['medicine'], mod:{ growth:0.02 }, dev:0.14, gain:{ stability:0.5 },
    histYear:1928, histNote:'フレミングがペニシリンを発見（1928年）。広く使われたのは1940年代から' },
  { id:'nuclear', name:'原子力', era:6, cost:24, requires:['electricity', 'engine'], mod:{ income:0.15,  }, gain:{},
    unlocks:['nuclear_plant', 'deterrence'],
    histYear:1942, histNote:'シカゴ大学の原子炉シカゴ・パイル1号が、初めて連鎖反応を起こした（1942年）' },
  { id:'green_rev', name:'緑の革命', era:6, cost:20, requires:['engine', 'antibiotics'], mod:{ growth:0.01 }, dev:0.17, gain:{},
    histYear:1960, histNote:'品種改良と化学肥料で穀物の収穫が大きく増えた（1960年代、要確認）' },
  { id:'spaceflight', name:'宇宙開発', era:6, cost:26, requires:['aviation', 'computer'], mod:{ income:0.10,  }, gain:{ culture:3, tech:2 },
    unlocks:['moon', 'satellite'],
    histYear:1957, histNote:'ソ連が人工衛星スプートニク1号を打ち上げた（1957年）' },
  // ---- 7 情報化 ----
  { id:'internet', name:'インターネット', era:7, cost:24, requires:['computer'], mod:{ income:0.25 }, dev:0.01, gain:{ culture:3, tech:3 },
    histYear:1969, histNote:'アメリカでARPANETが動き始めた（1969年）。ウェブ（WWW）が広まったのは1990年代' },
  { id:'genetics', name:'遺伝子工学', era:7, cost:24, requires:['antibiotics', 'computer'], mod:{ growth:0.01 }, dev:0.03, gain:{ tech:2 },
    histYear:1973, histNote:'遺伝子組み換えの技術が開発された（1973年）' },
  { id:'smartphone', name:'スマートフォン', era:7, cost:26, requires:['internet'], mod:{ income:0.20 }, gain:{ culture:3 },
    histYear:2007, histNote:'タッチパネルのスマートフォンが一気に広まり始めた（2007年ごろ、要確認）' },
  { id:'ai', name:'人工知能', era:7, cost:30, requires:['internet'], mod:{ income:0.30,  }, dev:0.02, gain:{ tech:5 },
    unlocks:['ai_fx'],
    histYear:2012, histNote:'深層学習（ディープラーニング）で画像認識が大きく進んだ（2012年ごろ、要確認）' }
];
