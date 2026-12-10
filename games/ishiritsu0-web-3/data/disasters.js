// ===== 天災・疫病・気候（src/disasters.js が使う） =====
// ◆種類（kind）
//   plague=疫病（交易でつながっている国・となりの地域に広がる）  quake=大地震  famine=飢饉  volcano=火山の噴火
// ◆史実の出来事（historical）：史実の年ごろに起きやすい。ふつうのイベントと同じく「史実とこの世界」の年表に並ぶ
//   year=史実の年  early/late=何年前から・何年後まで起きうるか  chance=その間のターンに起きる確率（25年あたり）
//   regions=起きる地域（疫病なら最初の地域。上から順に、持ち主のいる地域を選ぶ）
//   need=起きる条件（書いてあれば。疫病の「交易があること」など） fn(s) で自由に書ける
//   severity=人口の減り方（0.3 なら3割。医学の技術を持つ国ほど小さくなる） stab=安定度  city=都市レベルの減り方
//   global=true なら、ほかの地域にも飢饉などを起こす（火山の噴火で夏がなくなる、など）
//   hist=史実の説明（自信がないものは「要確認」）
// ◆ランダムな出来事（random）：毎ターン、chance（25年あたり）の確率で、どこかの地域に起きる
//   where=起きやすい地域（書いていなければ、人口の多い地域ほど起きやすい）
// ◆気候（climates）：その期間、north の地域の人口の上限と、飢饉の起きやすさが変わる
// ※年代・規模はどれも大まかな目安（要確認）。人口の減り方はゲームのための値。
var RK = window.RK = window.RK || {};
RK.DATA = RK.DATA || {};

RK.DATA.disasters = {
  // ---- 疫病の広がり方 ----
  plague: {
    rounds: 2,          // 1回の流行で広がる段階の数
    trade: 0.2,         // 交易協定のある国へうつる確率（1段階ごと）。交易の相手が多い国ほど、うつす先が多い
    border: 0.15,       // となりの地域（陸）へうつる確率
    tradeHub: 0.02,     // 交易の相手1国につき、その国から広がる確率がこれだけ上がる（交易が多いほど広がりやすい）
    medicine: { antibiotics: 0.25, genetics: 0.6 }   // その技術を持つ国では、人口の減り方がこの倍になる（かけ算）。近代医学（×0.5）は data/unlocks.js の medicine_fx
  },

  historical: [
    // ---- 疫病 ----
    { id:'athens_plague', kind:'plague', icon:'☠', name:'アテナイの疫病', year:-430, early:20, late:40, chance:0.7,
      regions:['greece'], severity:0.15, stab:-1,
      hist:'前430年、ペロポネソス戦争中のアテナイで疫病が流行し、指導者ペリクレスも亡くなった（病名は要確認）。' },
    { id:'antonine', kind:'plague', icon:'☠', name:'アントニヌスの疫病', year:165, early:20, late:40, chance:0.7,
      regions:['mesopot', 'levant', 'italia'], severity:0.12, stab:-1,
      hist:'165年ごろ、東方遠征から戻ったローマ軍とともに疫病が広がった（天然痘と考えられている。要確認）。' },
    { id:'justinian', kind:'plague', icon:'☠', name:'ユスティニアヌスのペスト', year:541, early:20, late:40, chance:0.7,
      regions:['egypt', 'levant'], severity:0.2, stab:-1,
      hist:'541年、エジプトからコンスタンティノープルへペストが広がり、東ローマ帝国の人口が大きく減った。' },
    { id:'black_death', kind:'plague', icon:'☠', name:'ペスト（黒死病）', year:1347, early:30, late:60, chance:0.8,
      regions:['pontic', 'steppe_w', 'mongolia'], severity:0.3, stab:-1.5,
      need:{ fn:function (s) { return Object.keys(s.diplo).some(function (k) { return s.diplo[k].trade; }); } },
      hist:'1347年、黒海沿岸からヨーロッパにペストが広まった。人口の3分の1ほどが失われたとも言われる（割合は要確認）。' },
    { id:'smallpox_americas', kind:'plague', icon:'☠', name:'新大陸の天然痘', year:1520, early:30, late:80, chance:0.8,
      regions:['mesoamerica', 'andes', 'n_america'], severity:0.45, stab:-2,
      need:{ fn:function (s) { return RK.DATA.nations.some(function (n) { return RK.alive(s, n.id) && RK.hasTech(s, n.id, 'navigation'); }); } },
      hist:'1520年ごろから、ヨーロッパ人がもちこんだ天然痘などで、アメリカ大陸の先住民の人口が激しく減った（減り方には諸説あり、要確認）。' },
    { id:'cholera', kind:'plague', icon:'☠', name:'コレラの世界的な流行', year:1817, early:20, late:40, chance:0.7,
      regions:['ganges', 'deccan'], severity:0.06, stab:-0.5,
      hist:'1817年、ベンガル地方からコレラが広がり、その後なんども世界的に流行した。' },
    { id:'spanish_flu', kind:'plague', icon:'☠', name:'スペインかぜ', year:1918, early:5, late:20, chance:0.95,
      regions:['n_america', 'gallia', 'germania'], severity:0.03, stab:-0.5,
      hist:'1918年から、インフルエンザ（スペインかぜ）が世界中で流行した（最初の流行の場所には諸説あり、要確認）。' },
    { id:'covid', kind:'plague', icon:'☠', name:'新型コロナウイルス感染症', year:2020, early:6, late:6, chance:0.98,
      regions:['china_s', 'china_n'], severity:0.002, stab:-0.3,
      hist:'2019年の終わりに確認された新型コロナウイルスの感染症が、2020年に世界中に広がった。' },
    // ---- 大地震 ----
    { id:'antioch', kind:'quake', icon:'🌋', name:'アンティオキア地震', year:526, early:10, late:30, chance:0.6,
      regions:['levant'], severity:0.05, stab:-0.5, city:1,
      hist:'526年、シリアのアンティオキアで大地震が起き、町が大きな被害を受けた（犠牲者数は要確認）。' },
    { id:'shaanxi', kind:'quake', icon:'🌋', name:'華県地震（陝西地震）', year:1556, early:10, late:30, chance:0.6,
      regions:['china_n'], severity:0.03, stab:-0.5, city:1,
      hist:'1556年、明の陝西で大地震が起き、記録に残るなかで最も多くの人が亡くなった地震の1つとされる（要確認）。' },
    { id:'lisbon', kind:'quake', icon:'🌋', name:'リスボン地震', year:1755, early:10, late:30, chance:0.6,
      regions:['hispania'], severity:0.02, stab:-0.5, city:1,
      hist:'1755年、ポルトガルのリスボンで大地震と津波が起き、ヨーロッパの思想にも大きな影響を与えた。' },
    { id:'kanto', kind:'quake', icon:'🌋', name:'関東大震災', year:1923, early:5, late:15, chance:0.9,
      regions:['japan_e'], severity:0.01, stab:-0.5, city:1,
      hist:'1923年9月1日、関東地方で大地震が起き、東京や横浜で火災が広がった。' },
    { id:'tohoku', kind:'quake', icon:'🌋', name:'東日本大震災', year:2011, early:5, late:10, chance:0.95,
      regions:['japan_e'], severity:0.002, stab:-0.3, city:0,
      hist:'2011年3月11日、東北地方の太平洋沖で大地震と大津波が起きた。' },
    // ---- 飢饉 ----
    { id:'great_famine', kind:'famine', icon:'🌾', name:'ヨーロッパの大飢饉', year:1315, early:10, late:30, chance:0.6,
      regions:['gallia', 'germania', 'britannia'], severity:0.08, stab:-1, spread:['gallia', 'germania', 'britannia', 'scandinavia'],
      hist:'1315年からの長雨と寒さで、北ヨーロッパで大飢饉が起きた。' },
    { id:'bengal', kind:'famine', icon:'🌾', name:'ベンガル飢饉', year:1770, early:10, late:30, chance:0.6,
      regions:['ganges'], severity:0.08, stab:-1,
      hist:'1770年、ベンガル地方で大飢饉が起きた（犠牲者数には諸説あり、要確認）。' },
    { id:'irish', kind:'famine', icon:'🌾', name:'ジャガイモ飢饉', year:1845, early:5, late:20, chance:0.6,
      regions:['britannia'], severity:0.05, stab:-1,
      hist:'1845年からジャガイモの病気が広がり、アイルランドで大飢饉が起きて、多くの人が移民となった。' },
    // ---- 火山 ----
    { id:'vesuvius', kind:'volcano', icon:'🌋', name:'ヴェスヴィオ火山の噴火', year:79, early:10, late:30, chance:0.6,
      regions:['italia'], severity:0.01, stab:-0.3, city:1,
      hist:'79年、ヴェスヴィオ火山が噴火し、ポンペイの町が火山灰にうもれた。' },
    { id:'tambora', kind:'volcano', icon:'🌋', name:'タンボラ山の噴火と「夏のない年」', year:1815, early:5, late:15, chance:0.7,
      regions:['nusantara'], severity:0.03, stab:-0.5, city:1, global:true,
      hist:'1815年、インドネシアのタンボラ山が大噴火した。翌1816年はヨーロッパや北アメリカで「夏のない年」となり、飢饉が起きた。' }
  ],

  random: [
    { kind:'plague',  icon:'☠',  name:'疫病の流行',     chance:0.12, severity:0.08, stab:-0.5 },
    { kind:'quake',   icon:'🌋', name:'大地震',         chance:0.2,  severity:0.03, stab:-0.3, city:1,
      where:['japan_w', 'japan_e', 'anatolia', 'persia', 'china_n', 'china_s', 'mesoamerica', 'andes', 'nusantara', 'greece', 'italia', 'levant', 'khorasan', 'tibet', 'n_america'] },
    { kind:'famine',  icon:'🌾', name:'飢饉',           chance:0.2,  severity:0.05, stab:-0.5 },
    { kind:'volcano', icon:'🌋', name:'火山の噴火',     chance:0.05, severity:0.02, stab:-0.3, city:1,
      where:['italia', 'japan_w', 'japan_e', 'nusantara', 'mesoamerica', 'andes', 'east_africa'] }
  ],

  climates: [
    { id:'warm', name:'中世の温暖期', icon:'☀', from:950, to:1250, capMult:1.04, famineMult:0.7,
      north:['britannia', 'scandinavia', 'germania', 'gallia', 'rus', 'siberia', 'manchuria', 'mongolia', 'steppe_w', 'n_america'],
      hist:'950年ごろから1250年ごろ、北の地域ではやや暖かい時期が続いたとされる（範囲や程度は要確認）。' },
    { id:'little_ice_age', name:'小氷期', icon:'❄', from:1300, to:1850, capMult:0.92, famineMult:2,
      north:['britannia', 'scandinavia', 'germania', 'gallia', 'rus', 'siberia', 'manchuria', 'mongolia', 'steppe_w', 'n_america', 'japan_e', 'korea', 'china_n'],
      hist:'1300年ごろから1850年ごろ、世界的に寒い時期が続き、凶作や飢饉が増えたとされる（範囲や程度は要確認）。' }
  ]
};
