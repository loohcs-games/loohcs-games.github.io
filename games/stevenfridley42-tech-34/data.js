// ===== アムルの隊商 データ =====
// 品物
const GOODS = {
  barley:  { name:'大麦',       unit:'袋',     note:'1袋＝約60リットル（1グルの1/5）', kg:36,   base:0.3,  vol:300 },
  dates:   { name:'ナツメヤシ', unit:'袋',     note:'干したナツメヤシの実',              kg:30,   base:0.45, vol:200 },
  wool:    { name:'羊毛',       unit:'束',     note:'1束＝10ミナ（約5kg）',              kg:5,    base:1.5,  vol:120 },
  textile: { name:'織物',       unit:'枚',     note:'上等な毛織物1枚（約2.5kg）',        kg:2.5,  base:6,    vol:80  },
  oil:     { name:'油',         unit:'壺',     note:'ゴマ油やオリーブ油（約10リットル）', kg:11,   base:2.5,  vol:80  },
  wine:    { name:'ワイン',     unit:'壺',     note:'北の山地のブドウ酒（約10リットル）', kg:11,   base:3.5,  vol:60  },
  tin:     { name:'錫',         unit:'ミナ',   note:'1ミナ＝約500g。銅と混ぜて青銅にする', kg:0.5,  base:6,    vol:150 },
  copper:  { name:'銅',         unit:'10ミナ', note:'10ミナ＝約5kg',                     kg:5,    base:4,    vol:60  },
  cedar:   { name:'杉材',       unit:'本',     note:'神殿や宮殿の梁にする大きな木材',     kg:40,   base:6,    vol:30  },
  lapis:   { name:'ラピスラズリ', unit:'シェケル', note:'東の果ての青い石。1シェケル＝約8g', kg:0.01, base:1.8,  vol:50  },
};
const GOOD_IDS = Object.keys(GOODS);

// 都市（m = 値段の倍率。小さいほど安く手に入る産地、大きいほど欲しがる町）
// 並び: barley dates wool textile oil wine tin copper cedar lapis
function M(a){ const o={}; GOOD_IDS.forEach((g,i)=>o[g]=a[i]); return o; }
const CITIES = {
  babylon: { name:'バビロン', lon:44.42, lat:32.54, scene:'meso', big:true, toll:0.03, donkey:22,
    king:'ハンムラビ', desc:'ハンムラビ王の都。いまは大国のひとつにすぎないが、やがて全メソポタミアを統一する。',
    m:M([0.7,0.75,1.0,0.85,1.0,1.4,1.15,1.3,1.6,1.25]) },
  sippar:  { name:'シッパル', lon:44.25, lat:33.06, scene:'meso', toll:0.02, donkey:22, temple:'シャマシュ（太陽神）',
    desc:'太陽神シャマシュの都。ナディートゥの僧院があり、商人と金貸しが集まる。',
    m:M([0.65,0.85,0.8,0.8,1.0,1.4,1.2,1.25,1.55,1.3]) },
  larsa:   { name:'ラルサ', lon:45.85, lat:31.28, scene:'meso', toll:0.03, donkey:22, king:'リム・シン',
    desc:'リム・シン王が南部を治める大国。ナツメヤシと穀物がとても豊か。',
    m:M([0.7,0.65,1.15,1.0,1.05,1.5,1.2,1.0,1.7,1.2]) },
  ur:      { name:'ウル', lon:46.10, lat:30.96, scene:'meso', zig:true, toll:0.02, donkey:23, port:true, temple:'ナンナ（月神）',
    desc:'月神ナンナの古い都。ディルムンとの海の交易の港。',
    m:M([0.75,0.6,1.2,1.05,1.1,1.6,1.25,0.85,1.8,1.15]) },
  dilmun:  { name:'ディルムン', lon:50.55, lat:26.15, scene:'island', toll:0.02, donkey:30, port:true,
    desc:'ペルシア湾の島（いまのバーレーン）。マガンの銅、メルッハ（インダス）の品が集まる。',
    m:M([1.5,0.7,1.5,1.4,1.3,1.6,1.3,0.6,1.7,0.9]) },
  susa:    { name:'スーサ', lon:48.25, lat:32.19, scene:'elam', toll:0.04, donkey:22,
    desc:'エラムの都。東の山の向こうから錫とラピスラズリが運ばれてくる。',
    m:M([0.9,1.1,1.1,1.3,1.1,1.4,0.6,1.1,1.3,0.7]) },
  eshnunna:{ name:'エシュヌンナ', lon:44.73, lat:33.48, scene:'meso', toll:0.03, donkey:21,
    desc:'ディヤラ川の強国。独自の法を持ち、東からの錫の道を押さえている。',
    m:M([0.8,0.9,1.0,1.0,0.9,1.3,0.85,1.15,1.4,0.95]) },
  assur:   { name:'アッシュル', lon:43.26, lat:35.46, scene:'assur', toll:0.02, donkey:15,
    desc:'アッシリア商人の町。錫と織物を集め、黒いロバの隊商でアナトリアへ送り出す。ロバが安い。',
    m:M([1.1,1.2,1.0,0.75,1.1,1.3,0.75,1.05,1.3,1.0]) },
  shubat:  { name:'シュバト・エンリル', lon:41.80, lat:36.90, scene:'north', toll:0.02, donkey:19,
    desc:'シャムシ・アダド王が「北メソポタミア王国」の都とした町。麦と羊の多い草原にある。',
    m:M([0.75,1.3,0.75,1.0,1.1,1.1,1.0,1.1,1.1,1.15]) },
  mari:    { name:'マリ', lon:40.89, lat:34.55, scene:'mari', big:true, toll:0.05, donkey:21,
    desc:'ユーフラテス川中流の宮殿都市。川を行き来する船と隊商から高い通行税を取る。',
    m:M([0.95,1.1,0.9,0.95,1.05,1.15,0.95,1.05,1.2,1.05]) },
  terqa:   { name:'テルカ', lon:40.57, lat:34.92, scene:'river', toll:0.02, donkey:17, temple:'ダガン（穀物の神）',
    desc:'ダガン神の町。ハブール川との合流点で、遊牧民の羊と羊毛が集まる。',
    m:M([0.7,1.2,0.7,1.05,1.1,1.2,1.15,1.15,1.3,1.2]) },
  emar:    { name:'エマル', lon:38.10, lat:36.00, scene:'river', toll:0.03, donkey:20,
    desc:'ユーフラテス川が東へ曲がる川港。ここで船の道と陸の道が乗り換わる。',
    m:M([0.9,1.3,0.8,1.1,0.95,0.9,1.15,1.1,1.0,1.2]) },
  aleppo:  { name:'ハラブ', lon:37.16, lat:36.20, scene:'syria', big:true, toll:0.03, donkey:20, temple:'アッドゥ（嵐の神）', king:'ヤムハドの王',
    desc:'ヤムハド王国の都（いまのアレッポ）。嵐の神アッドゥの神殿で名高い。ワインと油の産地。',
    m:M([1.0,1.4,1.0,1.2,0.75,0.65,1.3,1.0,0.9,1.25]) },
  qatna:   { name:'カトナ', lon:36.86, lat:34.84, scene:'syria', toll:0.02, donkey:20,
    desc:'草原の大都市。砂漠をこえる道と、海辺の国々をつなぐ。',
    m:M([1.0,1.4,0.9,1.2,0.75,0.8,1.35,1.05,0.85,1.3]) },
  ugarit:  { name:'ウガリット', lon:35.78, lat:35.60, scene:'coast', toll:0.03, donkey:21, port:true,
    desc:'地中海の港。山から切り出した杉材や、海の向こうのアラシヤ（キプロス）の銅が入る。',
    m:M([1.15,1.5,1.1,1.15,0.8,0.85,1.35,0.7,0.6,1.3]) },
  hazor:   { name:'ハツォル', lon:35.57, lat:33.02, scene:'syria', toll:0.02, donkey:20,
    desc:'カナンでいちばん大きな都市。はるばるマリから錫を買っていた。',
    m:M([1.0,1.4,1.0,1.25,0.7,0.8,1.5,1.1,0.85,1.35]) },
  kanesh:  { name:'カネシュ', lon:35.64, lat:38.85, scene:'anatolia', toll:0.04, donkey:18,
    desc:'アナトリア高原の町。アッシリア商人の居留区（カールム）があり、錫と織物が高く売れる。',
    m:M([1.0,1.6,1.1,1.65,1.3,1.2,1.4,0.75,1.0,1.4]) },
};
const CITY_IDS = Object.keys(CITIES);

// 道。t: land=陸路 desert=砂漠 mountain=山越え river=川沿い（a→bが下り、船が使える） sea=海
const ROUTES = [
  { a:'ur', b:'larsa', d:2, t:'land' },
  { a:'ur', b:'dilmun', d:9, t:'sea' },
  { a:'larsa', b:'babylon', d:7, t:'land' },
  { a:'larsa', b:'susa', d:10, t:'land' },
  { a:'sippar', b:'babylon', d:2, t:'river' },
  { a:'babylon', b:'susa', d:13, t:'land' },
  { a:'sippar', b:'eshnunna', d:3, t:'land' },
  { a:'eshnunna', b:'susa', d:11, t:'land' },
  { a:'eshnunna', b:'assur', d:9, t:'land' },
  { a:'mari', b:'sippar', d:14, t:'river' },
  { a:'terqa', b:'mari', d:2, t:'river' },
  { a:'emar', b:'terqa', d:9, t:'river' },
  { a:'terqa', b:'shubat', d:8, t:'land' },
  { a:'assur', b:'shubat', d:7, t:'land' },
  { a:'shubat', b:'emar', d:11, t:'land' },
  { a:'shubat', b:'kanesh', d:22, t:'mountain' },
  { a:'emar', b:'aleppo', d:4, t:'land' },
  { a:'aleppo', b:'kanesh', d:16, t:'mountain' },
  { a:'aleppo', b:'ugarit', d:5, t:'land' },
  { a:'aleppo', b:'qatna', d:6, t:'land' },
  { a:'qatna', b:'ugarit', d:6, t:'land' },
  { a:'qatna', b:'hazor', d:9, t:'land' },
  { a:'mari', b:'qatna', d:13, t:'desert' },
];
const ROUTE_TYPE_NAME = { land:'陸路', desert:'砂漠の道', mountain:'山越え', river:'川沿いの道', sea:'海路' };

// 月（バビロニアの暦。ニサヌ月は春、いまの3〜4月ごろ）
const MONTHS = ['ニサヌ','アイヤル','シマヌ','ドゥウズ','アブ','ウルル','タシュリトゥ','アラフサムナ','キスリム','テベトゥ','シャバトゥ','アッダル'];
const SEASON_OF = m => m<=2?'春':m<=5?'夏':m<=8?'秋':'冬';
const START_YEAR = 1780; // 紀元前

// 出自
const ORIGINS = {
  amurru: {
    name:'遊牧アムル人の若者', short:'遊牧民', start:'terqa', gender:'m', defName:'ヤキム・アッドゥ', age:18,
    silver:25, donkeys:2, drivers:0, guards:0, prov:30,
    skills:{ neg:2, nav:5, war:4, scr:1 },
    desc:'ヤミナ族の羊飼いの家に生まれた。持ち物はロバ2頭とわずかな銀だけ。だが荒野の道を知りつくし、遊牧民とは言葉が通じる。',
    perk:'砂漠の道で迷わず、水も少なくてすむ。遊牧民や略奪者と話をつけやすい。',
    goal:'テルカで羊毛を安く買い、シッパルやバビロンで売ってみよう。まずは銀100シェケルが目標。',
  },
  mari: {
    name:'マリの商家の跡取り', short:'商家', start:'mari', gender:'m', defName:'イッディン・ダガン', age:22,
    silver:120, donkeys:4, drivers:1, guards:0, prov:40,
    skills:{ neg:3, nav:2, war:2, scr:4 },
    desc:'マリで名の知れた商家の息子。父が急に亡くなり、小さな商売と借金を受け継いだ。王宮の役人とも顔なじみ。',
    perk:'マリでの信用が高く、通行税が安い。読み書きができ、相場の記録が正確。',
    goal:'父の借金180シェケルを2年以内（前1778年のニサヌ月まで）に、マリの金貸しへ返そう。',
    debt:{ to:'mari', amount:180, days:720, who:'マリの金貸しシン・イッディナム' },
  },
  assyria: {
    name:'アッシリアの遠隔地商人', short:'アッシリア商人', start:'assur', gender:'m', defName:'プズル・アッシュル', age:24,
    silver:350, donkeys:3, drivers:1, guards:0, prov:40,
    skills:{ neg:4, nav:3, war:2, scr:4 },
    desc:'アッシュルの商人の家の次男。仲間たちが出しあった「袋（ナルックム）」の資金300シェケルを預かり、はじめて自分の隊商を率いる。',
    perk:'交渉が上手で、カネシュのカールムで信用がある。アッシュルではロバが安い。',
    goal:'アッシュルで錫と織物を買い、カネシュで売ろう。4年以内に出資者へ450シェケルを返す約束だ。',
    debt:{ to:'assur', amount:450, days:1440, who:'アッシュルの出資者たち' },
  },
  naditu: {
    name:'シッパルのナディートゥ', short:'ナディートゥ', start:'sippar', gender:'f', defName:'アマト・シャマシュ', age:26,
    silver:250, donkeys:2, drivers:1, guards:1, prov:30,
    skills:{ neg:3, nav:3, war:2, scr:5 },
    agent:'弟のブル・シャマシュ',
    desc:'太陽神シャマシュに仕える独身の女性。僧院（ガグム）に住み、父から受けた持参金で土地や商売に投資する。旅には代理人の弟を送り出す。',
    perk:'シッパルで金貸しができる（年2割の利子）。神殿の加護で災難にあいにくい。読み書きが得意。',
    goal:'弟に隊商を任せて交易し、シッパルでは金貸しでも銀を増やそう。',
  },
};

// 史実のできごと（day = 前1780年ニサヌ月1日からの日数）
const NEWS = [
  { day: 4*360+40, title:'シャムシ・アダド王が亡くなる', text:'北メソポタミアを治めた大王シャムシ・アダドが亡くなった。北の道に略奪者が増え、アッシュルの商人たちは不安がっている。',
    effect:{ danger:{ shubat:1.8, assur:1.4, terqa:1.3 }, dur:300 } },
  { day: 5*360+20, title:'ジムリ・リムがマリの王になる', text:'追われていたマリの王家のジムリ・リムが戻り、マリの王となった。ハラブのヤムハド王が後ろ盾だ。',
    effect:{ demand:{ mari:{ wine:1.3, textile:1.2 } }, dur:200 } },
  { day: 8*360+100, title:'マリ王とハラブ王女の結婚', text:'ジムリ・リム王がハラブの王女シブトゥを妃に迎えた。マリでは祝いのワインと織物が飛ぶように売れている。',
    effect:{ demand:{ mari:{ wine:1.6, textile:1.4, oil:1.3 } }, dur:120 } },
  { day: 14*360+60, title:'エラムがエシュヌンナを攻め落とす', text:'東の大国エラムの軍がエシュヌンナを占領した。スーサへの道は兵だらけで危ない。',
    effect:{ danger:{ eshnunna:2.2, susa:2.0 }, demand:{ eshnunna:{ barley:1.6, textile:1.3 } }, dur:360 } },
  { day: 15*360+30, title:'エラム軍がバビロンに迫る', text:'エラム軍がさらに西へ進んだ。バビロンとマリは手を組んで戦っている。兵糧の大麦が値上がりしている。',
    effect:{ danger:{ susa:2.5, eshnunna:2.0, babylon:1.5 }, demand:{ babylon:{ barley:1.7 }, mari:{ barley:1.3 } }, dur:300 } },
  { day: 16*360+20, title:'ハンムラビ、エラム軍を追い払う', text:'ハンムラビ王がエラム軍を打ち破った。バビロンの名は一気に高まった。', effect:null },
  { day: 16*360+200, title:'ハンムラビ、ラルサを包囲', text:'ハンムラビ王が南のリム・シン王を攻め、ラルサを包囲している。南の道は危ない。',
    effect:{ danger:{ larsa:2.5, ur:1.6 }, demand:{ larsa:{ barley:1.8, dates:1.4 } }, dur:200 } },
  { day: 17*360+40, title:'ラルサ陥落', text:'ラルサが落ち、南部はハンムラビ王のものになった。バビロンの王は「シュメールとアッカドの王」を名のった。', effect:null },
  { day: 19*360+80, title:'ハンムラビ、マリを従える', text:'かつての同盟相手マリを、ハンムラビ王が攻め落とした。ジムリ・リム王の行方は知れない。',
    effect:{ danger:{ mari:2.0, terqa:1.5 }, dur:200 } },
  { day: 21*360+60, title:'マリの宮殿が焼かれる', text:'ハンムラビ王はマリの城壁を壊し、宮殿を焼き払った。ユーフラテス中流の大市場は消えてしまった。',
    effect:{ ruin:'mari' } },
  { day: 25*360+90, title:'エシュヌンナ滅亡', text:'ハンムラビ王がエシュヌンナを滅ぼした。メソポタミアはほぼひとつの王国になった。', effect:null },
  { day: 30*360+150, title:'ハンムラビ王が亡くなる', text:'大王ハンムラビが亡くなり、子のサムス・イルナが王となった。', effect:null },
];

// 用語
const GLOSSARY = [
  ['シェケル','銀の重さの単位。約8.3グラム。この時代には硬貨がなく、銀のかけらや輪を天びんで量って支払った。'],
  ['ミナ','60シェケル＝1ミナ（約500グラム）。大きな取引はミナで数える。'],
  ['グル','大麦などをはかる量の単位。約300リットル。ふつう1シェケルで1グルほどの大麦が買えた。'],
  ['アムル人','シリアの草原から来た西方の人々。羊を飼う遊牧民が多かったが、この時代にはバビロンやマリなど多くの王家がアムル人だった。'],
  ['カールム','「港」の意味。商人の居留区や組合のこと。カネシュのアッシリア商人のカールムが有名。'],
  ['ナルックム','「袋」の意味。アッシリアで、仲間が出しあって商人に預けた長期の資金。'],
  ['ナディートゥ','神に仕える独身の女性。シッパルのナディートゥは僧院に住みながら土地を買い、金を貸し、商売をした。'],
  ['粘土板','やわらかい粘土に葦のペンで楔形文字を押しつけて書く。契約書も手紙もこれで作った。'],
  ['通行税','町や王国に入るとき、荷の値打ちに応じて取られる税。マリは川を通る船の税で豊かだった。'],
  ['ストゥ人','草原の遊牧民。ときに隊商をおそう略奪者として、マリの手紙にもよく登場する。'],
];
