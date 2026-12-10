// ===== 地域データ（42地域） =====
// id        : 他のファイルから呼ぶための名前（英数字）
// fertility : 土地の豊かさ(1〜5)。自分で国を作るときの文化などに使う
// cap0      : 古代（技術がほとんどないとき）の人口の上限（万人）。紀元1年ごろの推計を目安にした（どれも大まかな目安、要確認）
//             技術が進むと、上限は data/real2026.js の「史実の2026年の人口」に向かって上がっていく（src/population.js）
// neighbors : 陸続きのとなり（片方に書けば両方向で有効）
// sea       : 海をこえたとなり。「大航海の航海術」を持つ国だけが使える
// start     : 紀元前500年の持ち主(owner)と人口(pop、単位は万人)。owner:null は無主
//             ※紀元前500年の人口は研究者の推計にも幅があるので、どれも大まかな目安（要確認）
// 地図の形は data/worldmap.js（tools/make_worldmap.py で本物の国境データから作ったもの）。
// 新しい地域を足すときは、tools/make_worldmap.py の表にも書き足して作り直す。
var RK = window.RK = window.RK || {};
RK.DATA = RK.DATA || {};

// 地図のズームボタン。regions に書いた地域がすべて見えるように拡大する
RK.DATA.mapViews = [
  { name:'世界全体' },
  { name:'ヨーロッパ・地中海', regions:['hispania','britannia','scandinavia','rus','pontic','anatolia','egypt','maghreb','africa'] },
  { name:'西アジア・インド', regions:['anatolia','egypt','arabia','persia','khorasan','steppe_w','indus','deccan','ganges','levant'] },
  { name:'東アジア', regions:['mongolia','manchuria','japan_e','japan_w','korea','china_n','china_s'] },
  { name:'アフリカ', regions:['maghreb','egypt','nubia','sahel','south_africa','east_africa','arabia'] },
  { name:'アメリカ', regions:['n_america','mesoamerica','andes'] },
  { name:'北アジア・太平洋', regions:['siberia','mongolia','japan_e','nusantara','oceania'] },
  { name:'日本列島・朝鮮半島', regions:['korea','japan_w','japan_e'] }
];

// 海峡：陸のとなりとしてつながっているが、ここをこえて攻めると攻撃力が下がる（config.js の straitMult）
RK.DATA.straits = [['gallia', 'britannia'], ['germania', 'britannia'],
                   ['germania', 'scandinavia'], ['britannia', 'scandinavia'], ['italia', 'africa'], ['hispania', 'maghreb']];

RK.DATA.regions = [
  { id:'hispania', name:'イベリア', fertility:3, cap0:420, neighbors:['gallia','maghreb'], sea:['n_america','mesoamerica'],
    start:{ owner:null, pop:250 } },
  { id:'gallia', name:'ガリア', fertility:4, cap0:600, neighbors:['hispania','italia','germania','britannia'], sea:[],
    start:{ owner:null, pop:400 } },
  { id:'britannia', name:'ブリテン', fertility:3, cap0:130, neighbors:['gallia','germania','scandinavia'], sea:['n_america'],
    start:{ owner:null, pop:50 } },
  { id:'germania', name:'ゲルマニア', fertility:3, cap0:300, neighbors:['gallia','britannia','italia','greece','scandinavia','rus'], sea:[],
    start:{ owner:null, pop:150 } },
  { id:'italia', name:'イタリア半島', fertility:3, cap0:600, neighbors:['gallia','germania','greece','africa'], sea:[],
    start:{ owner:'rome', pop:300 } },
  { id:'greece', name:'ギリシア・バルカン', fertility:3, cap0:340, neighbors:['italia','germania','pontic','anatolia','rus'], sea:[],
    start:{ owner:'greek', pop:300 } },
  { id:'pontic', name:'黒海北岸', fertility:2, cap0:170, neighbors:['greece','rus','steppe_w','anatolia'], sea:[],
    start:{ owner:'scythia', pop:100 } },
  { id:'scandinavia', name:'スカンディナヴィア', fertility:1, cap0:50, neighbors:['germania','britannia','rus'], sea:[],
    start:{ owner:null, pop:30 } },
  { id:'rus', name:'東ヨーロッパの森', fertility:2, cap0:210, neighbors:['germania','scandinavia','pontic','steppe_w','greece'], sea:[],
    start:{ owner:null, pop:100 } },
  { id:'anatolia', name:'アナトリア', fertility:3, cap0:600, neighbors:['greece','pontic','levant','mesopot','persia'], sea:[],
    start:{ owner:'persia', pop:400 } },
  { id:'levant', name:'シリア・パレスチナ', fertility:3, cap0:380, neighbors:['anatolia','mesopot','arabia','egypt'], sea:[],
    start:{ owner:'persia', pop:300 } },
  { id:'mesopot', name:'メソポタミア', fertility:4, cap0:420, neighbors:['anatolia','levant','arabia','persia'], sea:[],
    start:{ owner:'persia', pop:500 } },
  { id:'arabia', name:'アラビア', fertility:1, cap0:170, neighbors:['levant','mesopot','persia','nubia'], sea:['east_africa','deccan'],
    start:{ owner:null, pop:100 } },
  { id:'egypt', name:'エジプト', fertility:5, cap0:420, neighbors:['levant','africa','nubia'], sea:[],
    start:{ owner:'persia', pop:400 } },
  { id:'africa', name:'北アフリカ（カルタゴ）', fertility:3, cap0:260, neighbors:['italia','egypt','maghreb','sahel'], sea:[],
    start:{ owner:'carthage', pop:200 } },
  { id:'maghreb', name:'マグリブ', fertility:2, cap0:260, neighbors:['hispania','africa','sahel'], sea:[],
    start:{ owner:null, pop:150 } },
  { id:'nubia', name:'ヌビア・エチオピア', fertility:2, cap0:260, neighbors:['egypt','arabia','east_africa','sahel','south_africa'], sea:[],
    start:{ owner:null, pop:150 } },
  { id:'sahel', name:'サヘル（西アフリカ）', fertility:2, cap0:420, neighbors:['maghreb','africa','nubia','south_africa'], sea:[],
    start:{ owner:null, pop:300 } },
  { id:'east_africa', name:'東アフリカ', fertility:2, cap0:210, neighbors:['nubia','south_africa'], sea:['arabia','deccan'],
    start:{ owner:null, pop:150 } },
  { id:'south_africa', name:'中南部アフリカ', fertility:2, cap0:300, neighbors:['sahel','nubia','east_africa'], sea:['andes'],
    start:{ owner:null, pop:200 } },
  { id:'persia', name:'イラン高原', fertility:2, cap0:340, neighbors:['anatolia','mesopot','arabia','khorasan'], sea:[],
    start:{ owner:'persia', pop:400 } },
  { id:'khorasan', name:'ホラーサーン・バクトリア', fertility:2, cap0:300, neighbors:['persia','steppe_w','tarim','indus'], sea:[],
    start:{ owner:'persia', pop:300 } },
  { id:'steppe_w', name:'カザフ草原', fertility:1, cap0:80, neighbors:['pontic','rus','khorasan','tarim','mongolia'], sea:[],
    start:{ owner:null, pop:100 } },
  { id:'tarim', name:'タリム盆地（西域）', fertility:1, cap0:70, neighbors:['khorasan','steppe_w','mongolia','tibet','china_n'], sea:[],
    start:{ owner:null, pop:50 } },
  { id:'mongolia', name:'モンゴル高原', fertility:1, cap0:70, neighbors:['steppe_w','tarim','china_n','manchuria'], sea:[],
    start:{ owner:null, pop:50 } },
  { id:'tibet', name:'チベット', fertility:1, cap0:80, neighbors:['tarim','indus','ganges','china_s'], sea:[],
    start:{ owner:null, pop:50 } },
  { id:'indus', name:'インダス', fertility:3, cap0:760, neighbors:['khorasan','tibet','ganges','deccan'], sea:[],
    start:{ owner:null, pop:500 } },
  { id:'ganges', name:'ガンジス（北インド）', fertility:5, cap0:2720, neighbors:['indus','tibet','deccan','indochina'], sea:[],
    start:{ owner:'maurya', pop:1500 } },
  { id:'deccan', name:'デカン（南インド）', fertility:4, cap0:1530, neighbors:['indus','ganges'], sea:['arabia','east_africa','nusantara'],
    start:{ owner:null, pop:800 } },
  { id:'china_n', name:'華北', fertility:5, cap0:3230, neighbors:['tarim','mongolia','manchuria','china_s'], sea:[],
    start:{ owner:'han', pop:1500 } },
  { id:'china_s', name:'華南', fertility:4, cap0:1530, neighbors:['china_n','tibet','indochina'], sea:[],
    start:{ owner:null, pop:600 } },
  { id:'manchuria', name:'満州', fertility:2, cap0:130, neighbors:['mongolia','china_n','korea'], sea:[],
    start:{ owner:null, pop:100 } },
  { id:'korea', name:'朝鮮半島', fertility:3, cap0:170, neighbors:['manchuria'], sea:['japan_w'],
    start:{ owner:null, pop:80 } },
  { id:'japan_w', name:'西日本', fertility:3, cap0:260, neighbors:['japan_e'], sea:['korea'],
    start:{ owner:'japan', pop:30 } },
  { id:'japan_e', name:'東日本', fertility:2, cap0:170, neighbors:['japan_w'], sea:['n_america'],
    start:{ owner:null, pop:20 } },
  { id:'indochina', name:'インドシナ', fertility:3, cap0:340, neighbors:['ganges','china_s','nusantara'], sea:[],
    start:{ owner:null, pop:300 } },
  { id:'nusantara', name:'東南アジアの島々', fertility:3, cap0:340, neighbors:['indochina'], sea:['deccan','oceania'],
    start:{ owner:null, pop:200 } },
  { id:'n_america', name:'北アメリカ', fertility:2, cap0:130, neighbors:['mesoamerica'], sea:['hispania','britannia','japan_e','siberia'],
    start:{ owner:null, pop:100 } },
  { id:'mesoamerica', name:'メソアメリカ', fertility:3, cap0:420, neighbors:['n_america','andes'], sea:['hispania'],
    start:{ owner:null, pop:200 } },
  { id:'andes', name:'南アメリカ', fertility:2, cap0:340, neighbors:['mesoamerica'], sea:['south_africa'],
    start:{ owner:null, pop:200 } },
  { id:'siberia', name:'シベリア', fertility:1, cap0:20, neighbors:['rus','steppe_w','mongolia','manchuria'], sea:['japan_e'],
    start:{ owner:null, pop:10 } },
  { id:'oceania', name:'オセアニア', fertility:2, cap0:30, neighbors:[], sea:['nusantara'],
    start:{ owner:null, pop:30 } }
];
