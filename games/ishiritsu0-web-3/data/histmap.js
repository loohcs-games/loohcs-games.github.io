// ===== 史実の世界（歴史改変度をはかるための「くらべる相手」。src/chronicle.js が使う） =====
// 歴史改変度 ＝ 国名のちがい（30%）＋ 領土のちがい（40%）＋ 人口の分布のちがい（30%）を、それぞれ史実とくらべたもの。
// ※地域が大きく、勢力もまとめているので、どれも大まかな目安（年や勢力は要確認）。直したら歴史改変度の計算が変わる。
var RK = window.RK = window.RK || {};
RK.DATA = RK.DATA || {};

// ◆地域ごとに、史実でその地域をおもに治めていた勢力（nations.js の id。null は大きな国がない）
//   [年, 勢力] を古い順に。その年から次の行の年まで
RK.DATA.histOwners = {
  hispania:     [[-500, null], [-200, 'rome'], [418, 'spain'], [711, 'arab'], [756, 'spain']],
  gallia:       [[-500, null], [-50, 'rome'], [481, 'gaul']],
  britannia:    [[-500, null], [43, 'rome'], [410, null], [927, 'england']],
  germania:     [[-500, null], [843, 'german']],
  italia:       [[-500, 'rome'], [476, null], [1861, 'rome']],
  greece:       [[-500, 'greek'], [-146, 'rome'], [395, 'byzantine'], [1460, 'turk'], [1830, 'greek']],
  pontic:       [[-500, 'scythia'], [1240, 'mongol'], [1783, 'russia'], [1991, 'scythia']],
  scandinavia:  [[-500, null], [950, 'norse']],
  rus:          [[-500, null], [882, 'russia'], [1240, 'mongol'], [1480, 'russia']],
  anatolia:     [[-500, 'persia'], [-133, 'rome'], [395, 'byzantine'], [1071, 'turk']],
  levant:       [[-500, 'persia'], [-64, 'rome'], [395, 'byzantine'], [636, 'arab'], [1516, 'turk'], [1946, 'levant_s']],
  mesopot:      [[-500, 'persia'], [637, 'arab'], [1258, 'mongol'], [1534, 'turk'], [1932, 'mesopot_s']],
  arabia:       [[-500, null], [632, 'arab']],
  egypt:        [[-500, 'persia'], [-305, 'egypt_k'], [-30, 'rome'], [395, 'byzantine'], [641, 'arab'], [969, 'egypt_k'], [1517, 'turk'], [1805, 'egypt_k']],
  africa:       [[-500, 'carthage'], [-146, 'rome'], [439, null], [533, 'byzantine'], [698, 'arab'], [1574, 'turk'], [1956, 'carthage']],
  maghreb:      [[-500, null], [700, 'arab'], [1056, 'maghreb']],
  nubia:        [[-500, null], [-300, 'ethiopia']],
  sahel:        [[-500, null], [750, 'sahel']],
  east_africa:  [[-500, null], [960, 'swahili']],
  south_africa: [[-500, null], [1390, 'kongo']],
  persia:       [[-500, 'persia'], [651, 'arab'], [932, 'persia'], [1038, 'turk'], [1256, 'mongol'], [1501, 'persia']],
  khorasan:     [[-500, 'persia'], [50, 'central'], [651, 'arab'], [1370, 'central']],
  steppe_w:     [[-500, null], [552, 'mongol'], [1206, 'mongol'], [1465, 'kazakh'], [1731, 'russia'], [1991, 'kazakh']],
  tarim:        [[-500, null], [-60, 'han'], [940, 'tarim_s'], [1759, 'manchu'], [1912, 'han']],
  mongolia:     [[-500, null], [-209, 'mongol'], [1691, 'manchu'], [1911, 'mongol']],
  tibet:        [[-500, null], [633, 'tibet'], [1720, 'manchu'], [1951, 'han']],
  indus:        [[-500, null], [-322, 'maurya'], [50, 'central'], [711, 'arab'], [1206, 'maurya'], [1858, 'england'], [1947, 'indus_s']],
  ganges:       [[-500, 'maurya'], [1858, 'england'], [1947, 'maurya']],
  deccan:       [[-500, null], [-300, 'maurya'], [-50, 'india_s'], [1700, 'maurya'], [1858, 'england'], [1947, 'maurya']],
  china_n:      [[-500, 'han'], [1234, 'mongol'], [1368, 'han'], [1644, 'manchu'], [1912, 'han']],
  china_s:      [[-500, null], [-221, 'han'], [220, 'south_china'], [280, 'han'], [1127, 'south_china'], [1279, 'mongol'], [1368, 'han'], [1644, 'manchu'], [1912, 'han']],
  manchuria:    [[-500, null], [-37, 'korea'], [698, 'manchu'], [1912, 'han']],
  korea:        [[-500, null], [-37, 'korea'], [1910, 'japan'], [1945, 'korea']],
  japan_w:      [[-500, 'japan']],
  japan_e:      [[-500, null], [800, 'japan']],
  indochina:    [[-500, null], [100, 'khmer']],
  nusantara:    [[-500, null], [670, 'island'], [1800, null], [1945, 'island']],
  n_america:    [[-500, null], [1776, 'usa']],
  mesoamerica:  [[-500, null], [250, 'meso'], [1521, 'spain'], [1821, 'meso']],
  andes:        [[-500, null], [1438, 'andes'], [1533, 'spain'], [1822, 'andes']],
  siberia:      [[-500, null], [1650, 'russia']],
  oceania:      [[-500, null], [1788, 'england'], [1901, 'australia']]
};

// ◆世界の地域ごとの、史実の人口の割合（%）。年のあいだは、なめらかにつなぐ。合計が100でなくても、計算のときに直す
// 研究者の推計にも大きな幅があるので、ごく大まかな目安（要確認）
RK.DATA.histPop = {
  areas: {
    eastasia:  { name:'東アジア',           regions:['china_n', 'china_s', 'manchuria', 'korea', 'japan_w', 'japan_e', 'mongolia', 'tibet', 'tarim'] },
    southasia: { name:'南アジア',           regions:['indus', 'ganges', 'deccan'] },
    seasia:    { name:'東南アジア',         regions:['indochina', 'nusantara'] },
    westasia:  { name:'西アジア・北アフリカ', regions:['anatolia', 'levant', 'mesopot', 'arabia', 'persia', 'khorasan', 'egypt', 'africa', 'maghreb'] },
    europe:    { name:'ヨーロッパ',         regions:['hispania', 'gallia', 'britannia', 'germania', 'italia', 'greece', 'scandinavia', 'rus', 'pontic'] },
    central:   { name:'中央アジア・シベリア', regions:['steppe_w', 'siberia'] },
    africa:    { name:'サハラより南のアフリカ', regions:['nubia', 'sahel', 'east_africa', 'south_africa'] },
    americas:  { name:'南北アメリカ',       regions:['n_america', 'mesoamerica', 'andes'] },
    oceania:   { name:'オセアニア',         regions:['oceania'] }
  },
  shares: {
    '-500': { eastasia:22, southasia:28, seasia:4, westasia:18, europe:14, central:1.5, africa:7, americas:5, oceania:0.5 },
    '1':    { eastasia:28, southasia:30, seasia:4, westasia:13, europe:15, central:1.5, africa:6, americas:4, oceania:0.5 },
    '1000': { eastasia:25, southasia:28, seasia:5, westasia:11, europe:12, central:1.5, africa:11, americas:6, oceania:0.5 },
    '1500': { eastasia:30, southasia:25, seasia:5, westasia:7,  europe:17, central:1,   africa:10, americas:8, oceania:0.5 },
    '1800': { eastasia:37, southasia:20, seasia:4, westasia:5,  europe:20, central:1,   africa:7,  americas:3, oceania:0.2 },
    '1900': { eastasia:30, southasia:18, seasia:5, westasia:4,  europe:25, central:1,   africa:6,  americas:9, oceania:0.4 },
    '2026': { eastasia:21, southasia:25, seasia:8.5, westasia:6.5, europe:9, central:1, africa:15, americas:13, oceania:0.6 }
  }
};
