// ===== 地域の文化と宗教（独立の起きやすさに使う） =====
// 支配している国の文化・宗教（＝その国の本拠地の文化・宗教）と、地域の文化・宗教がちがうと、独立運動が起きやすくなる。
// 地域ごとに [年, 文化] / [年, 宗教] を古い順に並べる。その年から次の行の年までが、その文化・宗教。
// 大きな地域を1つにまとめているので、どれも「その地域でいちばん多い人たち」の大まかな目安（年はどれも要確認）。
var RK = window.RK = window.RK || {};
RK.DATA = RK.DATA || {};

RK.DATA.cultureNames = {
  latin:'ラテン系', greek:'ギリシア系', germanic:'ゲルマン系', celtic:'ケルト系', slavic:'スラヴ系', persian:'イラン系',
  semitic:'セム系（アラム・フェニキアなど）', arab:'アラブ系', egyptian:'古代エジプト系', berber:'ベルベル系', turkic:'トルコ系',
  mongolic:'モンゴル系', steppe:'草原のイラン系（スキタイなど）', chinese:'漢民族', manchu:'満州系', korean:'朝鮮系',
  japanese:'日本系', tibetan:'チベット系', indian:'インド系', seasian:'東南アジア系', ethiopian:'エチオピア・ヌビア系',
  westafrican:'西アフリカ系', bantu:'バントゥー系', american:'アメリカ先住民', siberian:'シベリアの諸民族', oceanian:'オセアニアの先住民'
};
RK.DATA.religionNames = {
  greco:'ギリシア・ローマの神々', christ:'キリスト教', islam:'イスラーム', zoro:'ゾロアスター教', egyptold:'古代エジプトの神々',
  semold:'古代オリエントの神々', hindu:'ヒンドゥー教（インドの宗教）', buddhism:'仏教', east:'東アジアの宗教（儒教・仏教・道教・神道）',
  tengri:'草原の天の神', trad:'その土地の伝統的な信仰'
};

RK.DATA.regionCulture = {
  hispania:     { culture:[[-500, 'celtic'], [0, 'latin']],               religion:[[-500, 'trad'], [400, 'christ'], [720, 'islam'], [1250, 'christ']] },
  gallia:       { culture:[[-500, 'celtic'], [300, 'latin']],             religion:[[-500, 'trad'], [500, 'christ']] },
  britannia:    { culture:[[-500, 'celtic'], [600, 'germanic']],          religion:[[-500, 'trad'], [650, 'christ']] },
  germania:     { culture:[[-500, 'germanic']],                           religion:[[-500, 'trad'], [800, 'christ']] },
  italia:       { culture:[[-500, 'latin']],                              religion:[[-500, 'greco'], [380, 'christ']] },
  greece:       { culture:[[-500, 'greek']],                              religion:[[-500, 'greco'], [380, 'christ']] },
  pontic:       { culture:[[-500, 'steppe'], [700, 'turkic'], [1000, 'slavic']], religion:[[-500, 'trad'], [990, 'christ']] },
  scandinavia:  { culture:[[-500, 'germanic']],                           religion:[[-500, 'trad'], [1050, 'christ']] },
  rus:          { culture:[[-500, 'slavic']],                             religion:[[-500, 'trad'], [990, 'christ']] },
  anatolia:     { culture:[[-500, 'greek'], [1100, 'turkic']],            religion:[[-500, 'greco'], [380, 'christ'], [1200, 'islam']] },
  levant:       { culture:[[-500, 'semitic'], [700, 'arab']],             religion:[[-500, 'semold'], [380, 'christ'], [700, 'islam']] },
  mesopot:      { culture:[[-500, 'semitic'], [700, 'arab']],             religion:[[-500, 'semold'], [650, 'islam']] },
  arabia:       { culture:[[-500, 'arab']],                               religion:[[-500, 'semold'], [630, 'islam']] },
  egypt:        { culture:[[-500, 'egyptian'], [800, 'arab']],            religion:[[-500, 'egyptold'], [400, 'christ'], [800, 'islam']] },
  africa:       { culture:[[-500, 'semitic'], [100, 'latin'], [700, 'berber'], [1100, 'arab']], religion:[[-500, 'semold'], [400, 'christ'], [750, 'islam']] },
  maghreb:      { culture:[[-500, 'berber']],                             religion:[[-500, 'trad'], [750, 'islam']] },
  nubia:        { culture:[[-500, 'ethiopian']],                          religion:[[-500, 'egyptold'], [350, 'christ']] },
  sahel:        { culture:[[-500, 'westafrican']],                        religion:[[-500, 'trad'], [1100, 'islam']] },
  east_africa:  { culture:[[-500, 'bantu']],                              religion:[[-500, 'trad'], [1900, 'christ']] },
  south_africa: { culture:[[-500, 'bantu']],                              religion:[[-500, 'trad'], [1900, 'christ']] },
  persia:       { culture:[[-500, 'persian']],                            religion:[[-500, 'zoro'], [800, 'islam']] },
  khorasan:     { culture:[[-500, 'persian']],                            religion:[[-500, 'zoro'], [100, 'buddhism'], [800, 'islam']] },
  steppe_w:     { culture:[[-500, 'steppe'], [550, 'turkic']],            religion:[[-500, 'tengri'], [1400, 'islam']] },
  tarim:        { culture:[[-500, 'steppe'], [850, 'turkic']],            religion:[[-500, 'trad'], [200, 'buddhism'], [1000, 'islam']] },
  mongolia:     { culture:[[-500, 'mongolic']],                           religion:[[-500, 'tengri'], [1580, 'buddhism']] },
  tibet:        { culture:[[-500, 'tibetan']],                            religion:[[-500, 'trad'], [700, 'buddhism']] },
  indus:        { culture:[[-500, 'indian']],                             religion:[[-500, 'hindu'], [1000, 'islam']] },
  ganges:       { culture:[[-500, 'indian']],                             religion:[[-500, 'hindu']] },
  deccan:       { culture:[[-500, 'indian']],                             religion:[[-500, 'hindu']] },
  china_n:      { culture:[[-500, 'chinese']],                            religion:[[-500, 'east']] },
  china_s:      { culture:[[-500, 'chinese']],                            religion:[[-500, 'east']] },
  manchuria:    { culture:[[-500, 'manchu'], [1800, 'chinese']],          religion:[[-500, 'tengri'], [1700, 'east']] },
  korea:        { culture:[[-500, 'korean']],                             religion:[[-500, 'trad'], [400, 'east']] },
  japan_w:      { culture:[[-500, 'japanese']],                           religion:[[-500, 'trad'], [550, 'east']] },
  japan_e:      { culture:[[-500, 'japanese']],                           religion:[[-500, 'trad'], [700, 'east']] },
  indochina:    { culture:[[-500, 'seasian']],                            religion:[[-500, 'trad'], [100, 'hindu'], [1200, 'buddhism']] },
  nusantara:    { culture:[[-500, 'seasian']],                            religion:[[-500, 'trad'], [400, 'hindu'], [1400, 'islam']] },
  n_america:    { culture:[[-500, 'american'], [1750, 'germanic']],       religion:[[-500, 'trad'], [1700, 'christ']] },
  mesoamerica:  { culture:[[-500, 'american'], [1650, 'latin']],          religion:[[-500, 'trad'], [1550, 'christ']] },
  andes:        { culture:[[-500, 'american'], [1700, 'latin']],          religion:[[-500, 'trad'], [1550, 'christ']] },
  siberia:      { culture:[[-500, 'siberian'], [1750, 'slavic']],         religion:[[-500, 'trad'], [1750, 'christ']] },
  oceania:      { culture:[[-500, 'oceanian'], [1850, 'germanic']],       religion:[[-500, 'trad'], [1850, 'christ']] }
};
