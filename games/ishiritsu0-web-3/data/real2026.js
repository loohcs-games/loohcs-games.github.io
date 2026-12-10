// ===== 史実の2026年（エンディングの世界レポートで比べる相手） =====
// 人口は各国の2024〜2025年ごろの推計をもとに、ゲームの40地域に大まかに割りふったもの（単位は万人）。
// 国境と地域はぴったり重ならないので、どれも目安です（要確認）。
// 南極と、太平洋の遠い小島は入っていません。
var RK = window.RK = window.RK || {};
RK.DATA = RK.DATA || {};

RK.DATA.real2026 = {
  worldPopText: '約83億人（国連の推計。要確認）',
  // 世界の人口の移り変わり（万人）。自動テストで比べる。研究者の推計にも幅があるので大まかな目安（要確認）
  worldHistory: { 1:23000, 1000:31000, 1500:46000, 1800:99000, 1900:165000, 1950:250000, 2026:830000 },

  // 地域ごと：pop=人口（万人）、states=その地域の主な国
  regions: {
    hispania:     { pop:5850,  states:'スペイン、ポルトガル' },
    gallia:       { pop:8930,  states:'フランス、ベルギー、スイス' },
    britannia:    { pop:7440,  states:'イギリス、アイルランド' },
    germania:     { pop:15910, states:'ドイツ、ポーランド、オランダ、チェコ、オーストリア' },
    italia:       { pop:5900,  states:'イタリア' },
    greece:       { pop:6780,  states:'ルーマニア、ギリシャ、セルビア、ハンガリー、ブルガリアなど' },
    pontic:       { pop:4000,  states:'ウクライナ、モルドバ' },
    scandinavia:  { pop:2780,  states:'スウェーデン、デンマーク、ノルウェー、フィンランド' },
    rus:          { pop:12500, states:'ロシア（ヨーロッパ側）、ベラルーシ、バルト三国' },
    anatolia:     { pop:8600,  states:'トルコ' },
    levant:       { pop:5680,  states:'シリア、イスラエル、ヨルダン、レバノン、パレスチナ' },
    mesopot:      { pop:4600,  states:'イラク' },
    arabia:       { pop:9800,  states:'サウジアラビア、イエメン、アラブ首長国連邦など' },
    egypt:        { pop:11600, states:'エジプト' },
    africa:       { pop:1970,  states:'チュニジア、リビア' },
    maghreb:      { pop:8500,  states:'アルジェリア、モロッコ' },
    nubia:        { pop:19600, states:'エチオピア、スーダン、南スーダンなど' },
    sahel:        { pop:49100, states:'ナイジェリア、ガーナ、コートジボワール、ニジェール、マリなど' },
    east_africa:  { pop:22200, states:'タンザニア、ケニア、ウガンダ、ソマリアなど' },
    south_africa: { pop:39200, states:'コンゴ民主共和国、南アフリカ、アンゴラ、モザンビークなど' },
    persia:       { pop:9200,  states:'イラン' },
    khorasan:     { pop:9800,  states:'アフガニスタン、ウズベキスタン、トルクメニスタン、タジキスタン' },
    steppe_w:     { pop:2800,  states:'カザフスタン、キルギス' },
    tarim:        { pop:2600,  states:'中華人民共和国（新疆）' },
    mongolia:     { pop:2750,  states:'モンゴル国、中華人民共和国（内モンゴル）' },
    tibet:        { pop:4000,  states:'中華人民共和国（チベット・青海）、ネパール' },
    indus:        { pop:25000, states:'パキスタン' },
    ganges:       { pop:97000, states:'インド（北部）、バングラデシュ' },
    deccan:       { pop:67700, states:'インド（南部）、スリランカ' },
    china_n:      { pop:41500, states:'中華人民共和国（華北）' },
    china_s:      { pop:86000, states:'中華人民共和国（華中・華南）、台湾' },
    manchuria:    { pop:9600,  states:'中華人民共和国（東北）' },
    korea:        { pop:7770,  states:'大韓民国、朝鮮民主主義人民共和国' },
    japan_w:      { pop:4490,  states:'日本（近畿・中国・四国・九州）' },
    japan_e:      { pop:7810,  states:'日本（関東・中部・東北・北海道）' },
    indochina:    { pop:27900, states:'ベトナム、タイ、ミャンマー、カンボジアなど' },
    nusantara:    { pop:41400, states:'インドネシア、フィリピン、マレーシア（島の部分）など' },
    n_america:    { pop:38800, states:'アメリカ合衆国、カナダ' },
    mesoamerica:  { pop:22800, states:'メキシコ、中央アメリカ、カリブ海の国々' },
    andes:        { pop:43800, states:'ブラジル、コロンビア、アルゼンチンなど' },
    siberia:      { pop:3500,  states:'ロシア（ウラル山脈より東のシベリア・極東）' },
    oceania:      { pop:4580,  states:'オーストラリア、パプアニューギニア、ニュージーランドなど' }
  },

  // 選べる国の「史実での行き先」：2026年にその地域を治めている国と、その範囲
  successors: {
    rome:   { name:'イタリア共和国', regions:['italia'],
              note:'西ローマ帝国は476年に滅び、東ローマ帝国も1453年に滅んだ。イタリアの統一は1861年。' },
    han:    { name:'中華人民共和国', regions:['china_n', 'china_s', 'manchuria', 'tarim', 'tibet'],
              note:'王朝の交代をくり返しながら、1949年に中華人民共和国が成立した。' },
    persia: { name:'イラン・イスラーム共和国', regions:['persia'],
              note:'アケメネス朝は前330年ごろ滅んだ。その後もイラン高原では多くの王朝が続き、1979年の革命で今の体制になった。' },
    maurya: { name:'インド共和国', regions:['ganges', 'deccan'],
              note:'マウリヤ朝は前2世紀に滅んだ。インドは1947年にイギリスから独立した。' },
    japan:  { name:'日本国', regions:['japan_w', 'japan_e'],
              note:'7世紀ごろから律令国家が整い、1947年に今の日本国憲法が施行された。' }
  },

  // 勢力ごとの「史実の2026年で、いちばん近い国」と、その国の人口が世界に占める割合（%）
  // 自動テスト（デバッグ画面）で、この世界の割合と並べて比べる。
  // 国連の推計（2024年版）をもとにした大まかな値（要確認）。世界は約83億人。
  // 1つの勢力に1つの国だけをあてている（インドの勢力 → インドだけ。パキスタン・バングラデシュは入れていない）
  factions: {
    han:      { name:'中華人民共和国', pct:16.9 },
    maurya:   { name:'インド', pct:17.7 },
    indus_s:  { name:'パキスタン', pct:3.1 },
    mesopot_s:{ name:'イラク', pct:0.6 },
    levant_s: { name:'シリア', pct:0.3 },
    kazakh:   { name:'カザフスタン', pct:0.25 },
    usa:      { name:'アメリカ合衆国', pct:4.2 },
    island:   { name:'インドネシア', pct:3.4 },
    sahel:    { name:'ナイジェリア', pct:2.9 },
    andes:    { name:'ブラジル', pct:2.6 },
    russia:   { name:'ロシア', pct:1.7 },
    meso:     { name:'メキシコ', pct:1.6 },
    ethiopia: { name:'エチオピア', pct:1.6 },
    japan:    { name:'日本', pct:1.5 },
    egypt_k:  { name:'エジプト', pct:1.4 },
    kongo:    { name:'コンゴ民主共和国', pct:1.4 },
    persia:   { name:'イラン', pct:1.1 },
    turk:     { name:'トルコ', pct:1.0 },
    german:   { name:'ドイツ', pct:1.0 },
    korea:    { name:'韓国と北朝鮮', pct:0.9 },
    khmer:    { name:'タイ', pct:0.9 },
    swahili:  { name:'タンザニア', pct:0.9 },
    england:  { name:'イギリス', pct:0.8 },
    gaul:     { name:'フランス', pct:0.8 },
    rome:     { name:'イタリア', pct:0.7 },
    spain:    { name:'スペイン', pct:0.6 },
    central:  { name:'アフガニスタン', pct:0.5 },
    maghreb:  { name:'モロッコ', pct:0.5 },
    scythia:  { name:'ウクライナ', pct:0.4 },
    arab:     { name:'サウジアラビア', pct:0.4 },
    australia:{ name:'オーストラリア', pct:0.3 },
    carthage: { name:'チュニジア', pct:0.15 },
    norse:    { name:'スウェーデン', pct:0.13 },
    greek:    { name:'ギリシャ', pct:0.12 },
    mongol:   { name:'モンゴル国', pct:0.04 }
  },

  // 史実の2026年についての短い事実（レポートの最後に出す）
  facts: [
    '人口が最も多い国はインドで、2023年に中国を上回ったとされる。',
    '経済規模（名目GDP）が最も大きい国はアメリカ合衆国、2番目は中国。',
    '国際連合の加盟国は193か国（2026年時点、要確認）。',
    '世界の人口の半分以上がアジアに住んでいる。'
  ]
};
