// ===== 世界データ：都市・建物・画像（画像は Wikimedia Commons） =====
const UP = 'https://upload.wikimedia.org/wikipedia/commons/';
const IMG = {
  satellite: UP + '9/90/Europe_satellite_image_location_map.jpg',
  title: WM + 'f/fc/Laurentius_de_Voltolina_001.jpg/1280px-Laurentius_de_Voltolina_001.jpg',
  lecture: WM + 'c/c9/Laurentius_de_Voltolina_Vorlesung_vor_Studenten_-_Min_1233_-_Kupferstichkabinett_Berlin.jpg/1280px-Laurentius_de_Voltolina_Vorlesung_vor_Studenten_-_Min_1233_-_Kupferstichkabinett_Berlin.jpg',
  scriptorium: WM + 'd/da/BL_Royal_Vincent_of_Beauvais.jpg/1280px-BL_Royal_Vincent_of_Beauvais.jpg',
  sorbonne: UP + 'd/d4/Sorbonne_17thc.jpg',
  notredame: WM + 'f/f7/Notre-Dame_de_Paris%2C_4_October_2017.jpg/1280px-Notre-Dame_de_Paris%2C_4_October_2017.jpg',
  louvre: UP + 'f/f5/Les_Tr%C3%A8s_Riches_Heures_du_duc_de_Berry_octobre.jpg',
  templars: UP + '0/09/Templars_Burning.jpg',
  merton: WM + '8/8f/Merton_College%2C_Oxford_from_Merton_Field.jpg/1280px-Merton_College%2C_Oxford_from_Merton_Field.jpg',
  archiginnasio: UP + 'a/a6/Bologna%2C_Archiginnasio_02.JPG',
  archiBlue: WM + 'e/e7/Archiginnasio_ora_blu_Bologna.jpg/1280px-Archiginnasio_ora_blu_Bologna.jpg',
  condottiere: WM + '4/4c/Malpaga10.JPG/1280px-Malpaga10.JPG',
  papes: WM + 'f/fc/Avignon_Palais_des_Papes_2013.jpg/1280px-Avignon_Palais_des_Papes_2013.jpg',
  autodafe: UP + '4/45/Pedro_Berruguete_Saint_Dominic_Presiding_over_an_Auto-da-fe_1495.jpg',
  oldpeter: UP + 'c/ce/Old_St_Peter%27s_Basilica%2C_Rome%2C_about_the_year_1450_restored_from_ancient_authorities.jpg',
  vatlib: WM + '5/56/Melozzo_da_Forl%C3%AC_001.jpg/1280px-Melozzo_da_Forl%C3%AC_001.jpg',
  alterhof: WM + '2/26/M%C3%BCnchen%2C_Alter_Hof%2C_sp%C3%A4tgotischer_Torturm_und_Erker_am_Affenturm_%2814282908665%29.jpg/1280px-M%C3%BCnchen%2C_Alter_Hof%2C_sp%C3%A4tgotischer_Torturm_und_Erker_am_Affenturm_%2814282908665%29.jpg',
  toledo: UP + 'f/f7/KathedraleToledo.jpg',
  cologne: WM + '0/04/K%C3%B6lner_Dom_-_Westfassade_2022_ohne_Ger%C3%BCst-0968_b.jpg/1280px-K%C3%B6lner_Dom_-_Westfassade_2022_ohne_Ger%C3%BCst-0968_b.jpg',
  mainz: UP + '5/53/Mainzer_Dom_nw.jpg',
  printer: UP + 'f/f8/Printer_in_1568-ce.png',
  prague: WM + '5/5e/Karl%C5%AFv_most_Praha%2C_Star%C3%A9_M%C4%9Bsto_20170810_007.jpg/1280px-Karl%C5%AFv_most_Praha%2C_Star%C3%A9_M%C4%9Bsto_20170810_007.jpg',
  karolinum: WM + 'b/b7/152_Univerzita_Karlova%2C_o_Karolinum_%28Universitat_Carolina%29.jpg/1280px-152_Univerzita_Karlova%2C_o_Karolinum_%28Universitat_Carolina%29.jpg',
  bethlehem: WM + '0/06/Betlemska_kaple.jpg/1280px-Betlemska_kaple.jpg',
  wittenberg: WM + 'f/fb/Schlosskirche_Wittenberg_I.jpg/1280px-Schlosskirche_Wittenberg_I.jpg',
  theses: WM + '2/20/Luther95theses.jpg/1280px-Luther95theses.jpg',
  malbork: WM + 'e/e6/Zesp%C3%B3%C5%82_Zamku_Krzy%C5%BCackiego_MALBORK_01.jpg/1280px-Zesp%C3%B3%C5%82_Zamku_Krzy%C5%BCackiego_MALBORK_01.jpg',
  westminster: WM + 'a/a6/Westminster_Hall_interior.jpg/1280px-Westminster_Hall_interior.jpg',
  tower: WM + 'e/ec/Tower_of_London_from_the_Shard_%288515883950%29.jpg/1280px-Tower_of_London_from_the_Shard_%288515883950%29.jpg',
  salamanca: UP + '3/30/University_of_Salamanca.jpg',
  montpellier: WM + 'd/d7/Cadran_solaire_de_la_Facult%C3%A9_de_m%C3%A9decine_de_Montpellier.jpg/1280px-Cadran_solaire_de_la_Facult%C3%A9_de_m%C3%A9decine_de_Montpellier.jpg',
  medicine: WM + '7/76/Anatomical_Man.jpg/1280px-Anatomical_Man.jpg',
  florence: WM + 'c/c7/Cattedrale_di_Santa_Maria_del_Fiore_%E2%80%93_Il_Duomo_di_Firenze.jpg/1280px-Cattedrale_di_Santa_Maria_del_Fiore_%E2%80%93_Il_Duomo_di_Firenze.jpg',
  vecchio: WM + 'b/b3/Piazza_della_signoria%2C_palazzo_vecchio%2C_veduta_01.jpg/1280px-Piazza_della_signoria%2C_palazzo_vecchio%2C_veduta_01.jpg',
  naples: UP + '1/14/Municip.jpg',
  venice: WM + '6/61/Venezia_Basilica_di_San_Marco_Fassade_2.jpg/1280px-Venezia_Basilica_di_San_Marco_Fassade_2.jpg',
  vienna: WM + 'd/dd/Wien_-_Stephansdom_%281%29.JPG/1280px-Wien_-_Stephansdom_%281%29.JPG',
  krakow: WM + '7/72/Jagiellonian_University%2C_Collegium_Maius_facade%2C_15_Jagiello%C5%84ska_street%2C_Old_Town%2C_Krak%C3%B3w%2C_Poland.jpg/1280px-Jagiellonian_University%2C_Collegium_Maius_facade%2C_15_Jagiello%C5%84ska_street%2C_Old_Town%2C_Krak%C3%B3w%2C_Poland.jpg',
  basel: WM + '4/44/Basler_-_Basler_M%C3%BCnster_Westfassade.jpg/1280px-Basler_-_Basler_M%C3%BCnster_Westfassade.jpg',
  constance: WM + '5/50/Konzilgeb%C3%A4ude_Konstanz-20160618.jpg/1280px-Konzilgeb%C3%A4ude_Konstanz-20160618.jpg',
  hagia: WM + '4/4a/Hagia_Sophia_%28228968325%29.jpeg/1280px-Hagia_Sophia_%28228968325%29.jpeg',
  constSiege: UP + 'e/e2/Le_si%C3%A8ge_de_Constantinople_%281453%29_by_Jean_Le_Tavernier_after_1455.jpg',
  plague: UP + '7/7d/Burying_Plague_Victims_of_Tournai.jpg',
  danse: WM + 'a/a7/Nuremberg_chronicles_-_Dance_of_Death_%28CCLXIIIIv%29.jpg/1280px-Nuremberg_chronicles_-_Dance_of_Death_%28CCLXIIIIv%29.jpg',
  schism: UP + '3/3c/Grandes_Chroniques_de_Frances_de_Charles_V_-_BNF_fr2813_f208_%28Clercs_se_disputant%29.jpg',
  condemn: WM + '1/10/1277_condemn_70.jpg/1280px-1277_condemn_70.jpg',
  husStake: WM + 'b/b0/Jan_Hus_at_the_Stake.jpg/1280px-Jan_Hus_at_the_Stake.jpg',
  husCouncil: WM + '7/76/Vaclav_Brozik_-_Hus.jpg/1280px-Vaclav_Brozik_-_Hus.jpg',
  worms: WM + '7/79/%D0%9B%D1%8E%D1%82%D0%B5%D1%80_%D0%B2_%D0%92%D0%BE%D1%80%D0%BC%D1%81%D0%B5.jpg/1280px-%D0%9B%D1%8E%D1%82%D0%B5%D1%80_%D0%B2_%D0%92%D0%BE%D1%80%D0%BC%D1%81%D0%B5.jpg',
  excom: WM + 'f/f7/Giorgio_Vasari%2C_Scomunica_di_Federico_II_da_parte_di_Gregorio_IX%2C_1572-73%2C_03_%28cropped%29.jpg/1280px-Giorgio_Vasari%2C_Scomunica_di_Federico_II_da_parte_di_Gregorio_IX%2C_1572-73%2C_03_%28cropped%29.jpg',
  bandits: UP + '8/85/Asalto_al_coche.jpg',
  gutenbergBible: WM + 'b/b6/Gutenberg_Bible%2C_Lenox_Copy%2C_New_York_Public_Library%2C_2009._Pic_01.jpg/1280px-Gutenberg_Bible%2C_Lenox_Copy%2C_New_York_Public_Library%2C_2009._Pic_01.jpg',
};

// 建物の type は町の中の描き方を決める：univ / church / palace / castle / library / shop / order / court
// river: 町を川が横切る
const CITIES = {
  paris: { name: 'パリ', lon: 2.35, lat: 48.86, realm: 'フランス王国', reason: 35, academy: true, img: IMG.notredame, river: true,
    desc: 'ヨーロッパ最高の神学の府・パリ大学を擁する学問の都。セーヌ左岸の学生街には各国から学生が集まる。フランス王の宮廷もここにある。',
    buildings: [
      { id: 'univ', type: 'univ', name: 'パリ大学（神学部）', img: IMG.sorbonne, desc: '論文を提出して審査を受ける。最も権威ある学会。', cmds: ['submit', 'teach'] },
      { id: 'quod', type: 'library', name: '大講堂（任意討論会）', img: IMG.lecture, desc: '年に二度、誰でも何でも問える公開討論。勝てば名声と理性度が上がる。', cmds: ['quodlibet'] },
      { id: 'louvre', type: 'palace', name: 'ルーヴル宮', img: IMG.louvre, desc: 'フランス王の城。王に謁見し、庇護を求める。', cmds: ['audience_france'] },
      { id: 'temple', type: 'order', name: 'テンプル騎士団パリ本部', img: IMG.templars, desc: '最強の騎士団。護衛を雇えるが、王に睨まれている。', cmds: ['hire_templar'] },
      { id: 'book', type: 'shop', name: '書籍商通り', img: IMG.scriptorium, desc: '注釈書や写本を購入できる。', cmds: ['shop'] },
    ] },
  oxford: { name: 'オックスフォード', lon: -1.26, lat: 51.75, realm: 'イングランド王国', reason: 42, academy: true, img: IMG.merton,
    desc: 'フランシスコ会の学者たちが自然学と論理学を発展させた大学町。教皇庁から遠く、自由な議論の気風がある。',
    buildings: [
      { id: 'univ', type: 'univ', name: 'オックスフォード大学', img: IMG.merton, desc: '論文を提出して審査を受ける。自然学・論理学に寛容。', cmds: ['submit', 'teach'] },
      { id: 'lab', type: 'library', name: 'フランシスコ会の観察室', img: IMG.scriptorium, desc: 'ベーコン以来の伝統。光学・自然学の研究が大きく進む「実地観察」ができる。', cmds: ['observe'] },
      { id: 'merton', type: 'shop', name: 'マートン学寮の写本室', img: IMG.merton, desc: '計算家たちの学寮。論理学・自然学の写本がある。', cmds: ['shop'] },
    ] },
  london: { name: 'ロンドン', lon: -0.12, lat: 51.51, realm: 'イングランド王国', reason: 30, academy: false, img: IMG.tower, river: true,
    desc: 'イングランド王国の首都。テムズ川沿いにロンドン塔がそびえ、ウェストミンスターには王の宮廷がある。',
    buildings: [
      { id: 'west', type: 'palace', name: 'ウェストミンスター・ホール', img: IMG.westminster, desc: 'イングランド王家の宮廷。ランカスター公ジョン・オブ・ゴーントに庇護を求められる。', cmds: ['audience_england'] },
      { id: 'port', type: 'shop', name: 'テムズ河岸の商館', img: IMG.tower, desc: '大陸からの書物が入る。傭兵も雇える。', cmds: ['shop', 'hire_merc'] },
    ] },
  bologna: { name: 'ボローニャ', lon: 11.34, lat: 44.49, realm: '教皇領', reason: 36, academy: true, img: IMG.archiginnasio,
    desc: '最古の大学。法学の中心地であり、学生が教師を雇う自治の伝統をもつ。傭兵隊長も多く集まる。',
    buildings: [
      { id: 'univ', type: 'univ', name: 'ボローニャ大学（法学部）', img: IMG.archiginnasio, desc: '論文を提出。政治哲学・倫理の論文は高く評価される。', cmds: ['submit', 'teach'] },
      { id: 'law', type: 'court', name: '法学博士の事務所', img: IMG.archiBlue, desc: '教会法に通じた弁護人を雇う。異端審問で弁護してくれる。', cmds: ['hire_lawyer', 'shop'] },
      { id: 'merc', type: 'castle', name: '傭兵斡旋所', img: IMG.condottiere, desc: 'コンドッティエーリ（傭兵）を安く雇える。', cmds: ['hire_merc'] },
    ] },
  florence: { name: 'フィレンツェ', lon: 11.26, lat: 43.77, realm: 'フィレンツェ共和国', reason: 40, academy: false, img: IMG.florence, river: true,
    desc: '毛織物と銀行業で栄える共和国。メディチ家の庇護のもと、古代ギリシア・ローマの学問を復興させる人文主義の中心地となっていく。',
    buildings: [
      { id: 'duomo', type: 'church', name: 'サンタ・マリア・デル・フィオーレ大聖堂', img: IMG.florence, desc: '巡礼で教会との仲を深める。', cmds: ['pilgrim'] },
      { id: 'signoria', type: 'palace', name: 'シニョリーア広場とヴェッキオ宮', img: IMG.vecchio, desc: 'メディチ家に庇護を求める。', cmds: ['audience_florence'] },
      { id: 'circle', type: 'shop', name: '人文主義者のサークル', img: IMG.scriptorium, desc: 'ギリシア語写本やプラトンの書が手に入る。', cmds: ['shop', 'teach'] },
    ] },
  venice: { name: 'ヴェネツィア', lon: 12.33, lat: 45.44, realm: 'ヴェネツィア共和国', reason: 38, academy: false, img: IMG.venice,
    desc: '地中海交易の女王。東方からの商品とともにギリシア語写本が流れ込む。のちに出版の一大中心地となる。',
    buildings: [
      { id: 'marco', type: 'church', name: 'サン・マルコ大聖堂', img: IMG.venice, desc: '巡礼で教会との仲を深める。', cmds: ['pilgrim'] },
      { id: 'press', type: 'shop', name: 'リアルト橋の商館と印刷所', img: IMG.printer, desc: '東方の写本・レンズを買える。印刷術の発明後は印刷もできる。', cmds: ['shop', 'print'] },
    ] },
  avignon: { name: 'アヴィニョン', lon: 4.81, lat: 43.95, realm: '教皇庁', reason: 10, academy: false, img: IMG.papes, river: true,
    desc: '教皇がローマを離れて住む「教皇のバビロン捕囚」の地。巨大な教皇宮殿に教皇・枢機卿・異端審問官が集う、教会権力の中枢。',
    buildings: [
      { id: 'palace', type: 'palace', name: '教皇宮殿', img: IMG.papes, desc: '教皇への謁見・献金。聖職者は昇進を願い出る。', cmds: ['papal_audience', 'donate', 'promote', 'simony', 'ban_field'] },
      { id: 'confess', type: 'church', name: 'ノートルダム・デ・ドン大聖堂（告解）', img: IMG.papes, desc: '献金と告解で異端の嫌疑を晴らす。', cmds: ['confess'] },
      { id: 'inq', type: 'court', name: '異端審問所', img: IMG.autodafe, desc: 'ライバルを告発できる。自分が呼び出される場所でもある。', cmds: ['accuse'] },
    ] },
  montpellier: { name: 'モンペリエ', lon: 3.88, lat: 43.61, realm: 'マヨルカ王国', reason: 34, academy: true, img: IMG.montpellier,
    desc: 'ヨーロッパ屈指の医学校がある町。アラビア医学とユダヤ人医師の伝統が息づく。',
    buildings: [
      { id: 'univ', type: 'univ', name: 'モンペリエ大学（医学部）', img: IMG.montpellier, desc: '論文提出。霊魂論・自然学の論文が評価される。', cmds: ['submit', 'teach'] },
      { id: 'med', type: 'library', name: '医師の診療所', img: IMG.medicine, desc: '傷や病を治療してもらえる。', cmds: ['heal'] },
    ] },
  rome: { name: 'ローマ', lon: 12.49, lat: 41.9, realm: '教皇領', reason: 12, academy: false, img: IMG.oldpeter, river: true,
    desc: '使徒ペトロの墓所。教皇がいなくとも巡礼者が絶えない永遠の都。古い図書館には貴重な写本が眠る。',
    buildings: [
      { id: 'peter', type: 'church', name: 'サン・ピエトロ大聖堂（旧聖堂）', img: IMG.oldpeter, desc: '巡礼で教会との仲を深める。聖職者は公会議を招集できる。調和派は「大全」を献呈できる。', cmds: ['pilgrim', 'council', 'summa'] },
      { id: 'lib', type: 'library', name: '教皇庁図書館', img: IMG.vatlib, desc: '稀覯写本を閲覧。神学・倫理・政治の講読が大きく進む。', cmds: ['archive'] },
    ] },
  naples: { name: 'ナポリ', lon: 14.27, lat: 40.85, realm: 'ナポリ王国', reason: 30, academy: true, img: IMG.naples,
    desc: 'トマス・アクィナスが学び、教えた南イタリアの大都市。のちにアラゴン王の宮廷に人文主義者が集った。',
    buildings: [
      { id: 'univ', type: 'univ', name: 'ナポリ大学', img: IMG.naples, desc: '皇帝フリードリヒ2世が創った国立大学。論文提出。', cmds: ['submit', 'teach'] },
    ] },
  munich: { name: 'ミュンヘン', lon: 11.58, lat: 48.14, realm: '神聖ローマ帝国', reason: 26, academy: false, img: IMG.alterhof,
    desc: '教皇と対立する皇帝ルートヴィヒ4世の宮廷（アルター・ホーフ）。破門された知識人たちの避難所となっている。',
    buildings: [
      { id: 'court', type: 'palace', name: '皇帝宮廷アルター・ホーフ', img: IMG.alterhof, desc: '皇帝に謁見し庇護を得る。教皇に追われた者の最後の砦。', cmds: ['audience_empire', 'dedicate'] },
      { id: 'exile', type: 'order', name: '亡命者の館', img: IMG.alterhof, desc: '教会に追われた者たちが身を寄せる。救出されたテンプル騎士団の残党もここにいるかもしれない。', cmds: ['hire_templar', 'hire_merc'] },
    ] },
  toledo: { name: 'トレド', lon: -4.02, lat: 39.86, realm: 'カスティーリャ王国', reason: 30, academy: false, img: IMG.toledo, river: true,
    desc: 'イスラム・ユダヤ・キリスト教の学問が交わった翻訳の都。アラビア語からアリストテレスやアヴェロエスがラテン語に訳された。',
    buildings: [
      { id: 'trans', type: 'library', name: '翻訳学派の写字室', img: IMG.toledo, desc: 'アラビア語文献の写本を購入。他では手に入らない貴重書がある。', cmds: ['shop', 'translate'] },
    ] },
  salamanca: { name: 'サラマンカ', lon: -5.66, lat: 40.96, realm: 'カスティーリャ王国', reason: 28, academy: true, img: IMG.salamanca,
    desc: 'イベリア半島最古の大学のひとつ。天文学と教会法で知られる。',
    buildings: [
      { id: 'univ', type: 'univ', name: 'サラマンカ大学', img: IMG.salamanca, desc: '論文提出。自然学・天文学に強い。', cmds: ['submit', 'teach', 'shop'] },
    ] },
  cologne: { name: 'ケルン', lon: 6.96, lat: 50.94, realm: '神聖ローマ帝国（ケルン大司教領）', reason: 26, academy: true, img: IMG.cologne, river: true,
    desc: 'ドミニコ会の高等学院（ストゥディウム・ゲネラーレ）がある。アルベルトゥスやエックハルトが教えた。',
    buildings: [
      { id: 'univ', type: 'univ', name: 'ドミニコ会高等学院', img: IMG.scriptorium, desc: '論文提出。神学・自然学に強い。', cmds: ['submit', 'teach', 'shop'] },
      { id: 'dom', type: 'church', name: 'ケルン大聖堂', img: IMG.cologne, desc: '東方三博士の聖遺物が祀られる。巡礼で信心が高まる。', cmds: ['pilgrim'] },
    ] },
  mainz: { name: 'マインツ', lon: 8.27, lat: 50.0, realm: '神聖ローマ帝国（マインツ大司教領）', reason: 22, academy: false, img: IMG.mainz, river: true,
    desc: 'ドイツ最大の大司教座。のちに活版印刷術がここで生まれる。',
    buildings: [
      { id: 'press', type: 'shop', name: 'グーテンベルクの印刷工房', img: IMG.printer, desc: '（印刷術の発明後）論文を大量に刷って全ヨーロッパに広める。', cmds: ['print'] },
      { id: 'arch', type: 'church', name: 'マインツ大聖堂', img: IMG.mainz, desc: '聖職者は贖宥状を売って資金を得られる。', cmds: ['indulgence', 'pilgrim'] },
    ] },
  basel: { name: 'バーゼル', lon: 7.59, lat: 47.56, realm: '神聖ローマ帝国（司教都市）', reason: 32, academy: false, img: IMG.basel, river: true,
    desc: 'ライン川の要衝。公会議の舞台となり、のちに印刷業と人文主義者エラスムスの町として知られる。',
    buildings: [
      { id: 'munster', type: 'church', name: 'バーゼル大聖堂', img: IMG.basel, desc: '公会議の会場。聖職者は公会議を招集できる。', cmds: ['pilgrim', 'council'] },
      { id: 'press', type: 'shop', name: 'フローベンの印刷所', img: IMG.printer, desc: '（印刷術の発明後）論文を刷って広める。', cmds: ['print'] },
    ] },
  constance: { name: 'コンスタンツ', lon: 9.17, lat: 47.66, realm: '神聖ローマ帝国（帝国都市）', reason: 24, academy: false, img: IMG.constance,
    desc: 'ボーデン湖畔の町。教会大分裂を終わらせる公会議が開かれ、ヤン・フスが火刑に処された。',
    buildings: [
      { id: 'konzil', type: 'palace', name: '公会議の館', img: IMG.constance, desc: '聖職者は公会議を招集できる。異端の告発もここで。', cmds: ['council', 'accuse'] },
    ] },
  prague: { name: 'プラハ', lon: 14.42, lat: 50.08, realm: 'ボヘミア王国', reason: 30, academy: true, img: IMG.prague, river: true,
    desc: '皇帝カール4世が中欧初の大学を開いた百塔の都。民衆の教会批判の声が強い。',
    buildings: [
      { id: 'univ', type: 'univ', name: 'プラハ大学（カロリヌム）', img: IMG.karolinum, desc: '論文提出。教会批判に寛容。', cmds: ['submit', 'teach'] },
      { id: 'bethle', type: 'church', name: 'ベツレヘム礼拝堂', img: IMG.bethlehem, desc: '民衆にチェコ語で説教する礼拝堂。民衆に思想を広める。', cmds: ['preach_people'] },
      { id: 'castle', type: 'castle', name: 'プラハ城', img: IMG.prague, desc: 'ボヘミア王に謁見し庇護を求める。', cmds: ['audience_bohemia'] },
    ] },
  vienna: { name: 'ウィーン', lon: 16.37, lat: 48.21, realm: 'オーストリア公国', reason: 26, academy: true, img: IMG.vienna,
    desc: 'ドナウ河畔のハプスブルク家の都。1365年に大学が創られた。',
    buildings: [
      { id: 'univ', type: 'univ', name: 'ウィーン大学', img: IMG.vienna, desc: '論文提出。', cmds: ['submit', 'teach'] },
      { id: 'stephan', type: 'church', name: 'シュテファン大聖堂', img: IMG.vienna, desc: '巡礼で教会との仲を深める。', cmds: ['pilgrim'] },
    ] },
  krakow: { name: 'クラクフ', lon: 19.94, lat: 50.06, realm: 'ポーランド王国', reason: 28, academy: true, img: IMG.krakow,
    desc: 'ポーランド王国の都。大学は天文学で名高く、のちにコペルニクスが学ぶ。',
    buildings: [
      { id: 'univ', type: 'univ', name: 'クラクフ大学（コレギウム・マイウス）', img: IMG.krakow, desc: '論文提出。天文観測もできる。', cmds: ['submit', 'teach', 'observe'] },
    ] },
  wittenberg: { name: 'ヴィッテンベルク', lon: 12.65, lat: 51.87, realm: 'ザクセン選帝侯領', reason: 20, academy: true, minYear: 12, img: IMG.wittenberg,
    desc: 'ザクセン選帝侯の小さな大学町。ここから世界を揺るがす運動が始まる……。',
    buildings: [
      { id: 'univ', type: 'univ', name: 'ヴィッテンベルク大学', img: IMG.wittenberg, desc: '論文提出。', cmds: ['submit', 'teach'] },
      { id: 'door', type: 'church', name: '城教会の扉', img: IMG.theses, desc: '討論のための論題を貼り出す場所。宗教改革の進言はここで。', cmds: ['reform'] },
      { id: 'saxon', type: 'palace', name: '選帝侯の城', img: IMG.wittenberg, desc: 'ザクセン選帝侯に庇護を求める。', cmds: ['audience_saxony'] },
    ] },
  marienburg: { name: 'マリエンブルク', lon: 19.03, lat: 54.04, realm: 'ドイツ騎士団国', reason: 10, academy: false, img: IMG.malbork, river: true,
    desc: 'ドイツ騎士団の巨大な赤レンガの城塞。騎士修道会として教会に忠実な戦士たちの本拠。',
    buildings: [
      { id: 'order', type: 'castle', name: 'ドイツ騎士団本部', img: IMG.malbork, desc: '精強な騎士を護衛に雇える。ただし教会と険悪な者には仕えない。', cmds: ['hire_teutonic'] },
    ] },
  constantinople: { name: 'コンスタンティノープル', lon: 28.98, lat: 41.01, realm: 'ビザンツ帝国', reason: 34, academy: false, img: IMG.hagia,
    desc: '千年の都。西欧が失ったプラトンやギリシア教父の原典が、ここの書庫には今も眠っている。',
    buildings: [
      { id: 'hagia', type: 'church', name: 'アヤソフィア', img: IMG.hagia, desc: '東方教会の大聖堂。', cmds: ['pilgrim'] },
      { id: 'greek', type: 'library', name: 'ギリシア写本の書庫', img: IMG.constSiege, desc: 'プラトンの原典を読む。神学・形而上学・霊魂論・倫理の講読が大きく進む。', cmds: ['greek', 'shop'] },
    ] },
};

// 追加の登場人物
NPCS.push(
  { id: 'gaunt', name: 'ジョン・オブ・ゴーント', life: '1340–1399', title: 'ランカスター公', city: 'london', stance: 'secular', fields: [], ab: 50, bias: [3, 2, 3], patron: 'england', join: 6,
    img: WM + 'd/d4/Johnofgaunt.jpg/250px-Johnofgaunt.jpg',
    bio: 'イングランド王エドワード3世の息子で、王国随一の実力者。教会の富を批判したウィクリフを保護し、1377年にロンドンでウィクリフが審問を受けた際にも付き添った。' },
  { id: 'cosimo', name: 'コジモ・デ・メディチ', life: '1389–1464', title: 'フィレンツェの銀行家', city: 'florence', stance: 'secular', fields: [], ab: 50, bias: [2, 3, 3], patron: 'florence', join: 10,
    img: WM + 'f/fa/Cosimo_di_Medici_%28Bronzino%29.jpg/250px-Cosimo_di_Medici_%28Bronzino%29.jpg', imgNote: 'ブロンズィーノ画（16世紀）',
    bio: 'メディチ銀行を率いたフィレンツェの事実上の支配者。学者・芸術家を惜しみなく支援し、フィチーノにプラトン全集の翻訳を託した。' },
  { id: 'ficino', name: 'マルシリオ・フィチーノ', life: '1433–1499', title: 'プラトン学者', city: 'florence', stance: 'harmony', fields: [0, 2, 1], ab: 84, bias: [3, 4, 2], join: 11,
    img: WM + '9/90/Portrait_of_Marsilio_Ficino.jpg/250px-Portrait_of_Marsilio_Ficino.jpg',
    bio: 'メディチ家の庇護のもとでプラトン全集をラテン語に翻訳し、フィレンツェの「プラトン・アカデミー」の中心となった。プラトン哲学とキリスト教の調和を目指した。' },
  { id: 'pico', name: 'ピコ・デラ・ミランドラ', life: '1463–1494', title: '人文主義者', city: 'florence', stance: 'separate', fields: [0, 5, 7], ab: 86, bias: [2, 4, 2], join: 13,
    img: WM + '4/4e/Pico1.jpg/250px-Pico1.jpg',
    bio: '『人間の尊厳について』の著者。あらゆる哲学・宗教の調和を唱え、900の命題を公開討論にかけようとしたが、教皇インノケンティウス8世に一部を異端として断罪された。' },
  { id: 'chrysoloras', name: 'マヌエル・クリュソロラス', life: '1350頃–1415', title: 'ギリシア語教師', city: 'florence', stance: 'secular', fields: [7, 5], ab: 74, bias: [4, 3, 2], join: 7,
    img: WM + 'c/cc/Manuel-chrysoloras-paolo-uccello-louvre-15th.jpg/250px-Manuel-chrysoloras-paolo-uccello-louvre-15th.jpg',
    bio: 'ビザンツの外交官・学者。1397年からフィレンツェでギリシア語を教え、イタリアにギリシア古典研究を根付かせた。コンスタンツ公会議の会期中に没した。' },
  { id: 'plethon', name: 'ゲミストス・プレトン', life: '1355頃–1452頃', title: 'ビザンツの哲学者', city: 'constantinople', stance: 'separate', fields: [0, 1, 6], ab: 85, bias: [2, 4, 2], join: 5,
    img: UP + 'a/a7/Benozzo_Gozzoli%2C_Pletone%2C_Cappella_dei_Magi.jpg', imgNote: 'ゴッツォリのフレスコ画に描かれたとされる姿',
    bio: 'プラトン哲学の復興を唱えたビザンツの哲学者。1438年のフェラーラ・フィレンツェ公会議に随行してイタリアの人文主義者に大きな影響を与えた。死後、著書『法律論』は異教的として焼かれた。' },
  { id: 'bessarion', name: 'ベッサリオン', life: '1403–1472', title: '枢機卿', city: 'constantinople', stance: 'harmony', fields: [0, 1], ab: 82, bias: [4, 3, 2], join: 9,
    img: WM + '1/11/Johannes_Bessarion_aport012.png/250px-Johannes_Bessarion_aport012.png',
    bio: 'ニカイア府主教からカトリックの枢機卿となったギリシア人学者。東西教会の合同に尽力し、自らのギリシア語写本の大コレクションをヴェネツィアに寄贈した。' },
  { id: 'copernicus', name: 'ニコラウス・コペルニクス', life: '1473–1543', title: '天文学者', city: 'krakow', stance: 'separate', fields: [3, 4], ab: 90, bias: [1, 3, 5], join: 16,
    img: WM + 'e/e2/Nikolaus_Kopernikus_MOT.jpg/250px-Nikolaus_Kopernikus_MOT.jpg',
    bio: 'クラクフ大学で学んだ天文学者・聖職者。太陽を宇宙の中心とする地動説を唱え、死の直前に『天球回転論』を出版した。' },
  { id: 'arnau', name: 'アルナルドゥス・デ・ウィラ・ノウァ', life: '1240頃–1311', title: '医師', city: 'montpellier', stance: 'separate', fields: [2, 5], ab: 78, bias: [2, 2, 5],
    img: WM + '1/19/Arnaldus_de_Villanova.jpg/250px-Arnaldus_de_Villanova.jpg',
    bio: 'モンペリエ大学で教えた医師。教皇や国王の侍医を務める一方、終末論的な著作でパリの神学者に告発され、死後に著作の一部が断罪された。' },
  { id: 'bradwardine', name: 'トマス・ブラドワディーン', life: '1300頃–1349', title: 'マートン学寮の計算家', city: 'oxford', stance: 'harmony', fields: [3, 7, 0], ab: 83, bias: [3, 4, 3],
    img: WM + 'b/b9/Geometria_speculativa._Thomas_Bradwardine.jpg/250px-Geometria_speculativa._Thomas_Bradwardine.jpg', imgNote: '著書『思弁的幾何学』の扉絵',
    bio: 'オックスフォード・マートン学寮の「計算家」の一人。運動を数学的に表す法則を提唱し、神学では恩寵の絶対性を論じた。カンタベリー大司教に選ばれた直後、黒死病で没した。' },
);
Object.assign(PATRONS, {
  england: { name: 'ランカスター公', npc: 'gaunt', city: 'london', defense: 22, pension: 10 },
  florence: { name: 'メディチ家', npc: 'cosimo', city: 'florence', defense: 16, pension: 18 },
});
ITEMS.push(
  { id: 'plato', name: 'プラトン全集（ギリシア語写本）', city: 'constantinople', price: 110, fields: [0, 1, 2, 5], bonus: 9, desc: '西欧ではほとんど読まれていなかったプラトンの原典。' },
  { id: 'timaeus', name: 'プラトン『ティマイオス』ラテン訳', city: 'florence', price: 50, fields: [3, 0], bonus: 5, desc: '中世で唯一広く読まれたプラトンの対話篇。' },
  { id: 'lens', name: 'ヴェネツィアのガラスレンズ', city: 'venice', price: 70, fields: [4, 3], bonus: 8, desc: 'ムラーノ島の職人による磨かれたレンズ。' },
  { id: 'alfonsine', name: '『アルフォンソ天文表』', city: 'salamanca', price: 60, fields: [3, 4], bonus: 6, desc: 'カスティーリャ王アルフォンソ10世が作らせた天文表。' },
  { id: 'gratian2', name: 'オッカム『論理学大全』写本', city: 'london', price: 60, fields: [7, 1], bonus: 6, desc: '唯名論の論理学の手引き。' },
);

const ROUTE_UI = {
  harmony: { img: NPCS.find(n => n.id === 'thomas').img, one: '哲学で信仰を支え、教会を内側から理性に従わせる', points: ['教会と協力して安全に研究', '論文20本・名声700で勝利', 'ローマで「大全」を献呈'] },
  separate: { img: NPCS.find(n => n.id === 'ockham').img, one: '信仰と理性を切り離し、教会の思想支配を崩す', points: ['教会に命を狙われる危険な道', '護衛と庇護者で身を守る', 'ルターと宗教改革を起こして勝利'] },
  church: { img: NPCS.find(n => n.id === 'pope').img, one: '修道士から教皇へ。哲学の「理性の毒」を抑え込む', points: ['説教・異端審問・禁書で戦う', '位階を昇り教皇を目指す', '宗教改革を防げば勝利'] },
};
const MENTOR = { harmony: 'albert', separate: 'bacon', church: 'bonaventure' };

// ---------- キャラ作成 ----------
// 主人公の肖像（中世絵画）。画像が届いたらここに追加する：{ src: 'img/portraits/p01.jpg', note: '出典' }
const PORTRAITS = [
  { src: 'img/portraits/p01.jpg', note: 'トンマーゾ・ダ・モデナ（1352）', order: 'dominican' },
  { src: 'img/portraits/p02.jpg', note: 'トンマーゾ・ダ・モデナ（1352）', order: 'dominican' },
  { src: 'img/portraits/p03.jpg', note: 'トンマーゾ・ダ・モデナ（1352）', order: 'dominican' },
  { src: 'img/portraits/p04.jpg', note: 'トンマーゾ・ダ・モデナ（1352）', order: 'dominican' },
  { src: 'img/portraits/p05.jpg', note: 'エル・グレコ《聖ドミニクス》', order: 'dominican' },
  { src: 'img/portraits/p06.jpg', note: 'シャセリオー《ラコルデール》', order: 'dominican' },
  { src: 'img/portraits/p07.jpg', note: 'ルーベンス《修道士の頭部》', order: 'franciscan' },
  { src: 'img/portraits/p08.jpg', note: '《聖フランチェスコ》（17世紀）', order: 'franciscan' },
  { src: 'img/portraits/p09.jpg', note: 'レンバッハ《フランシスコ会士》', order: 'franciscan' },
  { src: 'img/portraits/p10.jpg', note: 'フェルメール《地理学者》', order: 'secular' },
  { src: 'img/portraits/p11.jpg', note: 'テヴェ『著名人の肖像』（1584）', order: 'secular' },
  { src: 'img/portraits/p12.jpg', note: '聖職者の肖像（17世紀）', order: 'secular' },
];
const ORIGINS = {
  england: { name: 'イングランド', city: 'oxford', stat: { obs: 5 }, cities: ['oxford', 'london'], desc: 'オックスフォードから始まる。観察+5。ロンドン・オックスフォードの人物と親しい。', img: IMG.merton },
  france: { name: 'フランス', city: 'paris', stat: { auth: 5 }, cities: ['paris', 'avignon', 'montpellier'], desc: 'パリから始まる。博識+5。パリ・アヴィニョン・モンペリエの人物と親しい。', img: IMG.notredame },
  italy: { name: 'イタリア', city: 'bologna', stat: { rhet: 5 }, money: 30, cities: ['bologna', 'florence', 'venice', 'rome', 'naples'], desc: 'ボローニャから始まる。弁論+5、商人の家の出で所持金+30。イタリアの人物と親しい。', img: IMG.florence },
  empire: { name: 'ドイツ（神聖ローマ帝国）', city: 'cologne', stat: { logic: 5 }, cities: ['cologne', 'mainz', 'munich', 'basel', 'constance', 'wittenberg'], desc: 'ケルンから始まる。論理+5。帝国の町の人物と親しい。', img: IMG.cologne },
  iberia: { name: 'イベリア', city: 'toledo', stat: { auth: 3, obs: 3 }, cities: ['toledo', 'salamanca'], desc: 'トレドから始まる。翻訳学派でアラビア語の学問に触れて育った。博識+3、観察+3。', img: IMG.toledo },
  east: { name: 'ボヘミア・ポーランド', city: 'prague', stat: { faith: 5 }, cities: ['prague', 'krakow', 'vienna'], desc: 'プラハから始まる。信心+5。プラハ・クラクフ・ウィーンの人物と親しい。', img: IMG.prague },
};
const TRAITS = {
  ambitious: { name: '野心家', good: '名声の上がり方+20%', bad: '教会との関係-10', church: -10 },
  cautious: { name: '慎重', good: '異端の嫌疑の上がり方-25%', bad: '弁論-4', stat: { rhet: -4 } },
  pious: { name: '敬虔', good: '信心+8・教会との関係+10', bad: '論理-4', stat: { faith: 8, logic: -4 }, church: 10 },
  sharp: { name: '毒舌', good: '討論でいつも+8', bad: '全員の友好度-5', aff: -5 },
  diligent: { name: '勤勉', good: '講読・論証の伸び+15%', bad: '体が弱い（健康-15）', health: -15 },
  merchant: { name: '商才', good: 'お金の入り方+20%', bad: '博識-3', stat: { auth: -3 } },
  robust: { name: '頑健', good: '健康の減り方-30%', bad: '観察-3', stat: { obs: -3 } },
  charming: { name: '社交家', good: '全員の友好度+6', bad: '論理-3', aff: 6, stat: { logic: -3 } },
};

// ユーザー提供の肖像
NPCS.find(n => n.id === 'tempier').img = 'img/npc/tempier.jpg';
NPCS.find(n => n.id === 'tempier').imgNote = '同時代の肖像は残っていない（現代の想像画）';
NPCS.find(n => n.id === 'gerard').img = 'img/npc/gerard.jpg';
NPCS.find(n => n.id === 'gerard').imgNote = '13世紀の医学写本の挿絵（ゲラルドゥスとされる）';
