// ===== 国名の変化（王朝の交代）と、新しい国の出現 =====
// 勢力ごとに「史実ではこの年ごろ、こういう形で名前が変わった／国が現れた」を並べる。
// 年が来たら自動で変わるのではなく、毎ターン条件を調べて「起きるかどうか」を決める。
//   ・その勢力が生きているとき … need（条件）を満たし、内乱や革命なら安定度が低いほど起きやすい
//   ・その勢力が滅んでいる（まだ現れていない）とき … reviveIn の地域で、反乱・独立として現れる。
//     その地域をほかの国が治めていれば、いきなりは現れず、独立の気運が上がる（独立寸前をへて独立する）
//   ・史実の年から late 年たっても起きなければ「この世界では起きなかった」になり、その名前にはならない
//
// ◆1つの段階（steps の中の1つ）の書き方
//   id        : 勢力の中での名前（英数字）
//   name      : 新しい国名（fall のように名前を変えないときは省略）
//   year      : 史実の年（マイナスは紀元前）
//   early     : 史実より何年早くから起きうるか（省略すると config.js の dynEarly）
//   late      : 史実より何年おそくまで待つか（省略すると config.js の dynLate）
//   kind      : 起き方
//               appear=新しい国が現れる  unify=統一  reform=国の改革（名前だけ変わる）
//               civil=内乱・王朝の交代  revolution=革命  split=分裂  fall=崩壊（名前は変えない）
//               civil / revolution / split / fall は「安定度が低いほど起きやすく（8以上では起きない）」、まず「危機の兆し」になり、軍や地域を失う（src/crisis.js）
//   stabBelow : 安定度がこれ以下だと起きやすい（civil など）。config.js の dynStabBelow（5）より低いときだけ効く（起きにくくする）
//   need      : 勢力が生きているときの条件 { owns:['地域',..](すべて持つ) ownsAny:[..](どれか持つ)
//               minRegions:数(地域の数) fn:function(s){..} }
//   reviveIn  : 勢力が滅んでいる（まだない）とき、どこに現れるか（地域のidを上から順に調べる）
//   alsoTake  : 現れたとき、いっしょに取る地域（無主のときだけ）
//   split     : 分裂のとき { nation:'新しい国のid', name:'その国名', regions:[分かれていく地域] }
//   absorb    : 統一：起きたとき、この地域を「同じ文化で、力が自分の1.2倍より弱い国」が持っていれば、自国にまとめる
//   major     : true なら、プレイヤーの国でなくても年表の「史実とこの世界」に出す
//   hist      : 史実の説明（自信がないものは「要確認」と書く）
// ◆勢力ごとに anytime:true と書くと、史実の段階の年より前でも、独立運動が実を結べばいつでも独立できる
//
// ※地域が大きいので、同じ地域にあった複数の国（スペインとポルトガルなど）は1つにまとめている。
// ※元（モンゴル）と清（満州）は、中国の勢力ではなく、それぞれの勢力が華北を取ったときの名前にしている。
var RK = window.RK = window.RK || {};
RK.DATA = RK.DATA || {};

RK.DATA.dynasties = {
  // ---------- 中国 ----------
  han: { start:'周（春秋時代）', steps:[
    { id:'qin', name:'秦', year:-221, absorb:['china_s'], kind:'unify', need:{ owns:['china_n'] }, early:80, major:true,
      hist:'前221年、秦の始皇帝が中国を統一した。' },
    { id:'han', name:'漢', year:-202, kind:'civil', reviveIn:['china_n', 'china_s'], major:true,
      hist:'秦は前206年に滅び、前202年に劉邦が漢を建てた。' },
    { id:'wei', name:'魏（三国時代）', year:220, kind:'civil', reviveIn:['china_n'],
      hist:'220年に後漢が滅び、魏・呉・蜀の三国が争う時代になった。' },
    { id:'jin', name:'晋', year:265, kind:'civil', reviveIn:['china_n', 'china_s'],
      hist:'265年に晋（西晋）が建てられ、280年に中国を統一した。' },
    { id:'sui', name:'隋', year:581, absorb:['china_s'], kind:'civil', reviveIn:['china_n', 'china_s'], major:true,
      hist:'581年に隋が建てられ、589年に南北を統一した。' },
    { id:'tang', name:'唐', year:618, absorb:['china_s'], kind:'civil', reviveIn:['china_n', 'china_s'], major:true,
      hist:'618年、李淵が唐を建てた。' },
    { id:'song', name:'宋', year:960, absorb:['china_s'], kind:'civil', reviveIn:['china_n', 'china_s'],
      hist:'907年に唐が滅び、五代十国の分裂ののち、960年に趙匡胤が宋を建てた。' },
    { id:'ming', name:'明', year:1368, absorb:['china_s', 'china_n'], kind:'revolution', reviveIn:['china_s', 'china_n'], major:true,
      hist:'1368年、朱元璋が明を建て、元（モンゴル）を北へ追いやった。' },
    { id:'roc', name:'中華民国', year:1912, absorb:['china_s', 'china_n'], kind:'revolution', reviveIn:['china_s', 'china_n'], late:40, major:true,
      hist:'1911年の辛亥革命をへて、1912年に中華民国が成立し、清は滅んだ。' },
    { id:'prc', name:'中華人民共和国', year:1949, absorb:['china_s', 'china_n', 'manchuria'], kind:'revolution', reviveIn:['china_n', 'china_s'], late:40, major:true,
      hist:'国共内戦ののち、1949年に中華人民共和国が成立した。' } ] },

  // ---------- ペルシア（イラン） ----------
  persia: { start:'アケメネス朝ペルシア', steps:[
    { id:'seleucid', name:'セレウコス朝', year:-312, kind:'civil', reviveIn:['mesopot', 'persia'],
      hist:'アレクサンドロス大王の征服（前330年ごろ）のあと、部下のセレウコスが西アジアに王朝を開いた（前312年）。' },
    { id:'parthia', name:'パルティア', year:-247, kind:'civil', reviveIn:['khorasan', 'persia'],
      hist:'前247年ごろ、イラン系のパルティアが独立し、のちにイラン高原とメソポタミアを支配した（年は要確認）。' },
    { id:'sasanian', name:'ササン朝ペルシア', year:224, kind:'civil', reviveIn:['persia'], major:true,
      hist:'224年、アルダシール1世がパルティアを倒してササン朝を開いた。' },
    { id:'buyid', name:'ブワイフ朝', year:932, kind:'civil', reviveIn:['persia', 'mesopot'],
      hist:'932年ごろ、イラン系のブワイフ朝がおこり、のちにバグダードに入った（年は要確認）。' },
    { id:'safavid', name:'サファヴィー朝', year:1501, kind:'civil', reviveIn:['persia', 'khorasan'], major:true,
      hist:'1501年、イスマーイール1世がサファヴィー朝を開いた。' },
    { id:'qajar', name:'カージャール朝', year:1796, kind:'civil', reviveIn:['persia'],
      hist:'18世紀の終わりにカージャール朝がイランを治めた（1796年にアーガー・ムハンマドが即位。要確認）。' },
    { id:'pahlavi', name:'パフレヴィー朝', year:1925, kind:'civil', reviveIn:['persia'], late:40,
      hist:'1925年、レザー・シャーがパフレヴィー朝を開いた。' },
    { id:'iri', name:'イラン・イスラーム共和国', year:1979, kind:'revolution', reviveIn:['persia'], late:40,
      hist:'1979年のイラン革命で王政がたおれ、イスラーム共和国になった。' } ] },

  // ---------- ローマ・イタリア ----------
  rome: { start:'共和政ローマ', steps:[
    { id:'empire', name:'ローマ帝国', year:-27, kind:'civil', stabBelow:8, need:{ minRegions:3 }, early:60, major:true,
      hist:'内乱の時代をへて、前27年にオクタウィアヌスが「アウグストゥス」の称号を受け、帝政が始まった。' },
    { id:'divide', name:'西ローマ帝国', year:395, kind:'split', stabBelow:8, need:{ minRegions:6, ownsAny:['greece', 'anatolia', 'levant', 'egypt'] }, major:true,
      split:{ nation:'byzantine', name:'ビザンツ帝国（東ローマ帝国）', regions:['greece', 'anatolia', 'levant', 'egypt', 'mesopot', 'pontic', 'arabia', 'persia', 'khorasan', 'nubia'] },
      hist:'395年、テオドシウス帝の死後、ローマ帝国は東と西に分けて治められるようになった。' },
    { id:'fall', year:476, kind:'fall', stabBelow:6, major:true,
      hist:'476年、ゲルマン人の傭兵隊長オドアケルが西ローマ皇帝を退位させ、西ローマ帝国は滅んだ。' },
    { id:'italy', name:'イタリア王国', year:1861, absorb:['italia'], kind:'unify', need:{ owns:['italia'] }, reviveIn:['italia'], major:true,
      hist:'1861年、イタリア王国が成立し、イタリアの統一が進んだ。' },
    { id:'republic', name:'イタリア共和国', year:1946, kind:'reform', need:{ owns:['italia'] }, late:40,
      hist:'1946年の国民投票で王政が廃止され、イタリア共和国になった。' } ] },
  byzantine: { start:'ビザンツ帝国', steps:[] },

  // ---------- インド ----------
  maurya: { start:'マガダ国', steps:[
    { id:'maurya', name:'マウリヤ朝', year:-322, kind:'civil', reviveIn:['ganges'], major:true,
      hist:'前322年ごろ、チャンドラグプタがマウリヤ朝を開いた（年は要確認）。' },
    { id:'shunga', name:'シュンガ朝', year:-185, kind:'civil', reviveIn:['ganges'],
      hist:'前185年ごろ、マウリヤ朝がたおれ、シュンガ朝にかわった（年は要確認）。' },
    { id:'gupta', name:'グプタ朝', year:320, kind:'civil', reviveIn:['ganges'], major:true,
      hist:'320年ごろ、チャンドラグプタ1世がグプタ朝を開いた（年は要確認）。' },
    { id:'harsha', name:'ヴァルダナ朝', year:606, kind:'civil', reviveIn:['ganges'],
      hist:'606年、ハルシャ王が即位し、北インドを治めた（要確認）。' },
    { id:'delhi', name:'デリー・スルタン朝', year:1206, kind:'civil', reviveIn:['indus', 'ganges'],
      hist:'1206年、デリーを都とするイスラーム王朝（奴隷王朝）がおこった。' },
    { id:'mughal', name:'ムガル帝国', year:1526, kind:'civil', reviveIn:['indus', 'ganges'], major:true,
      hist:'1526年、バーブルがパーニーパットの戦いに勝ち、ムガル帝国を開いた。' },
    { id:'india', name:'インド', year:1947, kind:'revolution', reviveIn:['ganges', 'deccan'], late:40, major:true,
      hist:'1947年、インドはイギリスから独立した（共和国になったのは1950年）。' } ] },
  india_s: { start:'南インドの王国', steps:[
    { id:'satavahana', name:'サータヴァーハナ朝', year:-50, kind:'appear', reviveIn:['deccan'],
      hist:'紀元前1世紀ごろ、デカン高原にサータヴァーハナ朝がおこった（年代は要確認）。' },
    { id:'chola', name:'チョーラ朝', year:850, kind:'civil', reviveIn:['deccan'],
      hist:'9世紀なかごろ、南インドでチョーラ朝が力をのばし、海の交易で栄えた（要確認）。' },
    { id:'vijayanagara', name:'ヴィジャヤナガル王国', year:1336, kind:'civil', reviveIn:['deccan'],
      hist:'1336年、南インドにヴィジャヤナガル王国がおこった。' } ] },

  // ---------- 日本 ----------
  japan: { start:'日本列島のクニグニ（弥生時代）', steps:[
    { id:'yamato', name:'ヤマト政権（倭）', year:250, kind:'reform', need:{ owns:['japan_w'] }, early:100, late:150,
      hist:'3世紀後半ごろ、近畿地方を中心にヤマト政権がまとまっていった（時期は要確認）。' },
    { id:'ritsuryo', name:'日本（律令国家）', year:701, kind:'reform', need:{ owns:['japan_w'] }, major:true,
      hist:'701年に大宝律令が定められ、律令国家の仕組みが整った。「日本」という国号もこのころ使われ始めたとされる（要確認）。' },
    { id:'kamakura', name:'鎌倉幕府', year:1185, kind:'civil', reviveIn:['japan_e', 'japan_w'], major:true,
      hist:'1185年、源頼朝が守護・地頭を置き、鎌倉に武士の政権ができた（1192年に征夷大将軍）。' },
    { id:'muromachi', name:'室町幕府', year:1336, kind:'civil', reviveIn:['japan_w', 'japan_e'],
      hist:'1336年、足利尊氏が京都に幕府を開いた（1338年に征夷大将軍）。' },
    { id:'edo', name:'江戸幕府', year:1603, absorb:['japan_e', 'japan_w'], kind:'civil', reviveIn:['japan_e', 'japan_w'], major:true,
      hist:'戦国時代をへて、1603年に徳川家康が江戸に幕府を開いた。' },
    { id:'meiji', name:'大日本帝国', year:1868, absorb:['japan_e', 'japan_w'], kind:'revolution', reviveIn:['japan_e', 'japan_w'], major:true,
      hist:'1868年に明治新政府ができ、1889年に大日本帝国憲法が発布された。' },
    { id:'nihonkoku', name:'日本国', year:1947, kind:'reform', need:{ ownsAny:['japan_w', 'japan_e'] }, reviveIn:['japan_e', 'japan_w'], late:40,
      hist:'1947年、日本国憲法が施行された。' } ] },

  // ---------- ギリシア ----------
  greek: { start:'ギリシア諸ポリス', steps:[
    { id:'macedon', name:'マケドニア王国', year:-338, kind:'unify', need:{ owns:['greece'] },
      hist:'前338年、マケドニアがカイロネイアの戦いに勝ち、ギリシアの諸ポリスを従えた。' },
    { id:'kingdom', name:'ギリシャ王国', year:1832, kind:'revolution', reviveIn:['greece'],
      hist:'1821年に独立戦争が始まり、1832年にギリシャ王国の独立が認められた。' },
    { id:'republic', name:'ギリシャ共和国', year:1974, kind:'reform', need:{ owns:['greece'] }, late:40,
      hist:'1974年、国民投票で王政が廃止された。' } ] },

  // ---------- 北アフリカ・黒海 ----------
  carthage: { start:'カルタゴ', steps:[
    { id:'tunisia', name:'チュニジア', year:1956, kind:'revolution', reviveIn:['africa'], late:40,
      hist:'カルタゴは前146年にローマに滅ぼされた。その地は1956年にチュニジアとしてフランスから独立した。' } ] },
  scythia: { start:'スキタイ', steps:[
    { id:'sarmatia', name:'サルマタイ', year:-200, kind:'civil', reviveIn:['pontic', 'steppe_w'],
      hist:'前3〜前2世紀ごろ、黒海北岸ではスキタイにかわってサルマタイが力をもった（要確認）。' },
    { id:'khazar', name:'ハザール', year:650, kind:'civil', reviveIn:['pontic', 'steppe_w'],
      hist:'7世紀なかごろ、黒海とカスピ海の北にハザールの国ができた（要確認）。' },
    { id:'ukraine', name:'ウクライナ', year:1991, kind:'revolution', reviveIn:['pontic'], late:30,
      hist:'1991年、ソ連の解体のなかでウクライナが独立した。' } ] },

  // ---------- アラブ ----------
  arab: { start:'イスラーム勢力', steps:[
    { id:'caliphate', name:'正統カリフ', year:632, kind:'appear', reviveIn:['arabia'], early:10, major:true,
      hist:'632年にムハンマドが亡くなり、カリフ（後継者）のもとでイスラーム勢力が急速に広がった。' },
    { id:'umayyad', name:'ウマイヤ朝', year:661, kind:'civil', reviveIn:['levant', 'arabia'],
      hist:'661年、ムアーウィヤがダマスクスを都にウマイヤ朝を開いた。' },
    { id:'abbasid', name:'アッバース朝', year:750, kind:'revolution', reviveIn:['mesopot', 'arabia'], major:true,
      hist:'750年、アッバース家がウマイヤ朝を倒し、のちにバグダードを都にした。' },
    { id:'saudi', name:'サウジアラビア', year:1932, kind:'unify', reviveIn:['arabia'], need:{ owns:['arabia'] }, late:40,
      hist:'1932年、イブン・サウードがサウジアラビア王国を建てた。' } ] },

  // ---------- 草原の勢力 ----------
  mongol: { start:'モンゴル高原の部族', steps:[
    { id:'xiongnu', name:'匈奴', year:-209, kind:'appear', reviveIn:['mongolia'],
      hist:'前209年ごろ、冒頓単于のもとで匈奴がモンゴル高原をまとめた。' },
    { id:'xianbei', name:'鮮卑', year:150, kind:'civil', reviveIn:['mongolia', 'manchuria'],
      hist:'2世紀なかごろ、鮮卑が匈奴にかわってモンゴル高原で力をもった（要確認）。' },
    { id:'gokturk', name:'突厥', year:552, kind:'civil', reviveIn:['mongolia', 'steppe_w'],
      hist:'552年、トルコ系の突厥がおこり、草原の大帝国になった。' },
    { id:'uyghur', name:'ウイグル', year:744, kind:'civil', reviveIn:['mongolia'],
      hist:'744年、ウイグルが突厥にかわってモンゴル高原を支配した。' },
    { id:'mongol', name:'モンゴル帝国', year:1206, kind:'unify', need:{ owns:['mongolia'] }, reviveIn:['mongolia'], early:20, major:true,
      hist:'1206年、テムジンがチンギス・カンとなり、モンゴル帝国を開いた。' },
    { id:'yuan', name:'元', year:1271, kind:'reform', need:{ owns:['china_n'] }, late:60, major:true,
      hist:'1271年、フビライが国号を元とし、1279年に南宋を滅ぼした。' },
    { id:'northyuan', name:'北元（モンゴル）', year:1368, kind:'reform', late:60,
      need:{ owns:['mongolia'], fn:function (s) { return s.regions.china_n.owner !== 'mongol'; } },
      hist:'1368年、元は明に追われて北へ退き、北元と呼ばれた。' },
    { id:'mpr', name:'モンゴル人民共和国', year:1924, kind:'revolution', reviveIn:['mongolia'], late:40,
      hist:'1911年に独立を宣言し、1924年にモンゴル人民共和国が成立した（1992年からモンゴル国）。' } ] },
  manchu: { start:'満州の部族', steps:[
    { id:'balhae', name:'渤海', year:698, kind:'appear', reviveIn:['manchuria'],
      hist:'698年、大祚栄が満州に渤海（はじめは震国）を建てた。' },
    { id:'liao', name:'遼（契丹）', year:916, kind:'civil', reviveIn:['manchuria', 'mongolia'],
      hist:'916年、耶律阿保機が契丹の国（のちの遼）を建てた。' },
    { id:'jin', name:'金', year:1115, kind:'civil', reviveIn:['manchuria'],
      hist:'1115年、女真の完顔阿骨打が金を建てた。' },
    { id:'houjin', name:'後金', year:1616, kind:'civil', reviveIn:['manchuria'],
      hist:'1616年、ヌルハチが後金を建てた。' },
    { id:'qing', name:'清', year:1636, kind:'reform', need:{ owns:['manchuria'] }, major:true,
      hist:'1636年に国号を清とし、1644年に北京に入って中国を支配した。' } ] },
  central: { start:'中央アジアの勢力', steps:[
    { id:'kushan', name:'クシャーナ朝', year:50, kind:'appear', reviveIn:['khorasan'],
      hist:'1世紀ごろ、バクトリアからインド北西部にかけてクシャーナ朝がおこった（年代は要確認）。' },
    { id:'hephthal', name:'エフタル', year:450, kind:'civil', reviveIn:['khorasan', 'steppe_w'],
      hist:'5世紀なかごろ、遊牧民のエフタルが中央アジアで力をもった（要確認）。' },
    { id:'timur', name:'ティムール朝', year:1370, kind:'civil', reviveIn:['khorasan', 'steppe_w'], major:true,
      hist:'1370年、ティムールがサマルカンドを都に国を開いた。' },
    { id:'afghan', name:'アフガニスタン（ドゥッラーニー朝）', year:1747, kind:'civil', reviveIn:['khorasan'],
      hist:'1747年、アフマド・シャーがドゥッラーニー朝を開き、今のアフガニスタンのもとになった。' } ] },
  turk: { start:'トルコ系の部族', steps:[
    { id:'seljuk', name:'セルジューク朝', year:1038, kind:'appear', reviveIn:['khorasan', 'persia'],
      hist:'1038年ごろ、トルコ系のセルジューク朝がおこり、1055年にバグダードに入った（要確認）。' },
    { id:'ottoman', name:'オスマン帝国', year:1299, kind:'unify', need:{ owns:['anatolia'] }, reviveIn:['anatolia'], major:true,
      hist:'1299年ごろ、アナトリアにオスマン帝国がおこった（年は要確認）。1453年にコンスタンティノープルを征服した。' },
    { id:'turkey', name:'トルコ共和国', year:1923, kind:'revolution', reviveIn:['anatolia'], late:40, major:true,
      hist:'第一次世界大戦のあと、1923年にトルコ共和国が成立した。' } ] },

  // ---------- ヨーロッパ ----------
  gaul: { start:'ガリアの諸部族', steps:[
    { id:'frank', name:'フランク王国', year:481, kind:'civil', reviveIn:['gallia', 'germania'], major:true,
      hist:'481年、クローヴィスがフランク人の王になり、のちにガリアの大部分を治めた（年は要確認）。' },
    { id:'verdun', name:'西フランク王国', year:843, kind:'split', stabBelow:8, need:{ owns:['gallia'], ownsAny:['germania', 'italia'] },
      split:{ nation:'german', name:'東フランク王国', regions:['germania', 'italia', 'scandinavia', 'rus'] },
      hist:'843年のヴェルダン条約で、フランク王国は3つに分かれた。' },
    { id:'france', name:'フランス王国', year:987, kind:'civil', reviveIn:['gallia'],
      hist:'987年、ユーグ・カペーが王になり、カペー朝のフランス王国が始まった。' },
    { id:'revolution', name:'フランス共和国', year:1792, kind:'revolution', reviveIn:['gallia'], major:true,
      hist:'1789年にフランス革命が始まり、1792年に王政が廃止された。' },
    { id:'empire', name:'フランス帝国', year:1804, kind:'civil', stabBelow:8, reviveIn:['gallia'],
      hist:'1804年、ナポレオンが皇帝になった。' },
    { id:'third', name:'フランス共和国', year:1870, kind:'revolution', reviveIn:['gallia'],
      hist:'1870年、普仏戦争の敗北で帝政がたおれ、ふたたび共和政になった。' } ] },
  german: { start:'ゲルマン人の部族', steps:[
    { id:'eastfrank', name:'東フランク王国', year:843, kind:'appear', reviveIn:['germania'],
      hist:'843年のヴェルダン条約で、東フランク王国ができた。' },
    { id:'hre', name:'神聖ローマ帝国', year:962, kind:'reform', need:{ owns:['germania'] }, major:true,
      hist:'962年、オットー1世がローマ教皇から皇帝の冠を受けた。' },
    { id:'reich', name:'ドイツ帝国', year:1871, absorb:['germania'], kind:'unify', need:{ owns:['germania'] }, reviveIn:['germania'], major:true,
      hist:'1871年、プロイセンを中心にドイツ帝国が成立した。' },
    { id:'weimar', name:'ドイツ共和国', year:1919, kind:'revolution', reviveIn:['germania'], late:30,
      hist:'第一次世界大戦の敗北で帝政がたおれ、1919年にヴァイマル憲法ができた。' },
    { id:'frg', name:'ドイツ連邦共和国', year:1949, kind:'civil', reviveIn:['germania'], late:40,
      hist:'第二次世界大戦のあと、1949年にドイツ連邦共和国（西ドイツ）ができた。1990年に東西ドイツが統一した。' } ] },
  england: { start:'ブリテンの諸王国', steps:[
    { id:'england', name:'イングランド王国', year:927, kind:'appear', reviveIn:['britannia'],
      hist:'927年ごろ、アゼルスタンのもとでイングランドが1つの王国にまとまった（要確認）。' },
    { id:'norman', name:'イングランド王国（ノルマン朝）', year:1066, kind:'civil', reviveIn:['britannia'],
      hist:'1066年、ノルマンディー公ウィリアムがイングランドを征服した。' },
    { id:'gb', name:'グレートブリテン王国', year:1707, kind:'reform', need:{ owns:['britannia'] },
      hist:'1707年、イングランドとスコットランドが合同した。' },
    { id:'uk', name:'イギリス（連合王国）', year:1801, kind:'reform', need:{ owns:['britannia'] }, major:true,
      hist:'1801年、アイルランドと合同し、連合王国になった。' } ] },
  spain: { start:'イベリアの部族', steps:[
    { id:'visigoth', name:'西ゴート王国', year:418, kind:'appear', reviveIn:['hispania'],
      hist:'418年に西ゴート人が南ガリアに王国を建て、のちにイベリア半島の大部分を治めた（要確認）。' },
    { id:'cordoba', name:'後ウマイヤ朝', year:756, kind:'civil', reviveIn:['hispania'],
      hist:'756年、ウマイヤ家のアブド・アッラフマーンがイベリア半島に後ウマイヤ朝を開いた。' },
    { id:'castile', name:'カスティーリャ王国', year:1035, kind:'civil', reviveIn:['hispania'],
      hist:'11世紀、イベリア半島北部でカスティーリャ王国が力をのばした（年は要確認）。' },
    { id:'spain', name:'スペイン王国', year:1479, absorb:['hispania'], kind:'unify', need:{ owns:['hispania'] }, reviveIn:['hispania'], major:true,
      hist:'1479年、カスティーリャとアラゴンが合同してスペイン王国ができた（ポルトガルは別の国。ゲームでは同じ地域）。' } ] },
  russia: { start:'東スラヴの部族', steps:[
    { id:'kiev', name:'キエフ公国', year:882, kind:'appear', reviveIn:['rus', 'pontic'],
      hist:'882年ごろ、キエフを中心にルーシの国がまとまった（要確認）。' },
    { id:'moscow', name:'モスクワ大公国', year:1480, kind:'revolution', reviveIn:['rus'],
      hist:'1480年、モスクワ大公国がモンゴル（キプチャク・ハン国）の支配から抜け出した。' },
    { id:'empire', name:'ロシア帝国', year:1721, kind:'reform', need:{ owns:['rus'] }, major:true,
      hist:'1721年、ピョートル1世が皇帝（インペラートル）を名のった。' },
    { id:'soviet', name:'ソビエト連邦', year:1922, kind:'revolution', reviveIn:['rus'], major:true,
      hist:'1917年のロシア革命ののち、1922年にソビエト連邦ができた。' },
    { id:'rf', name:'ロシア連邦', year:1991, kind:'revolution', reviveIn:['rus'], late:30, major:true,
      hist:'1991年、ソビエト連邦が解体し、ロシア連邦になった。' } ] },
  norse: { start:'北欧の部族', steps:[
    { id:'denmark', name:'デンマーク王国', year:950, kind:'appear', reviveIn:['scandinavia'],
      hist:'10世紀なかごろ、デンマークが王国としてまとまった（ヴァイキングの時代、要確認）。' },
    { id:'kalmar', name:'カルマル同盟', year:1397, kind:'unify', need:{ owns:['scandinavia'] },
      hist:'1397年、デンマーク・ノルウェー・スウェーデンがカルマル同盟を結んだ。' },
    { id:'sweden', name:'スウェーデン王国', year:1523, kind:'civil', reviveIn:['scandinavia'],
      hist:'1523年、スウェーデンがカルマル同盟から離れ、グスタフ・ヴァーサが王になった。' } ] },

  // ---------- アジアのほかの地域 ----------
  korea: { start:'朝鮮半島のクニグニ', steps:[
    { id:'goguryeo', name:'高句麗', year:-37, kind:'appear', reviveIn:['manchuria', 'korea'],
      hist:'伝承では前37年に高句麗が建てられた（要確認）。' },
    { id:'silla', name:'新羅', year:676, absorb:['korea'], kind:'unify', need:{ owns:['korea'] }, reviveIn:['korea'],
      hist:'676年、新羅が朝鮮半島の大部分をまとめた。' },
    { id:'goryeo', name:'高麗', year:918, kind:'civil', reviveIn:['korea'],
      hist:'918年、王建が高麗を建て、936年に半島をまとめた。' },
    { id:'joseon', name:'朝鮮王朝', year:1392, kind:'civil', reviveIn:['korea'],
      hist:'1392年、李成桂が朝鮮王朝を開いた。' },
    { id:'empire', name:'大韓帝国', year:1897, kind:'reform', need:{ owns:['korea'] },
      hist:'1897年、国号を大韓帝国とした。' },
    { id:'rok', name:'大韓民国', year:1948, kind:'revolution', reviveIn:['korea'], late:40,
      hist:'1945年に日本の支配が終わり、1948年に大韓民国と朝鮮民主主義人民共和国ができた（ゲームでは同じ地域）。' } ] },
  tibet: { start:'チベットの部族', steps:[
    { id:'tubo', name:'吐蕃', year:633, kind:'appear', reviveIn:['tibet'],
      hist:'7世紀前半、ソンツェン・ガンポのもとで吐蕃がチベットをまとめた（年は要確認）。' } ] },
  khmer: { start:'インドシナのクニグニ', steps:[
    { id:'funan', name:'扶南', year:100, kind:'appear', reviveIn:['indochina'],
      hist:'1世紀ごろ、メコン川の下流に扶南がおこり、海の交易で栄えた（年代は要確認）。' },
    { id:'angkor', name:'アンコール朝（クメール王国）', year:802, kind:'civil', reviveIn:['indochina'], major:true,
      hist:'802年、ジャヤヴァルマン2世がアンコール朝を開いた（年は要確認）。' },
    { id:'ayutthaya', name:'アユタヤ朝', year:1351, kind:'civil', reviveIn:['indochina'],
      hist:'1351年、タイのアユタヤ朝がおこった。' },
    { id:'siam', name:'シャム（ラタナコーシン朝）', year:1782, kind:'civil', reviveIn:['indochina'],
      hist:'1782年、ラーマ1世がバンコクを都にラタナコーシン朝を開いた（ベトナムなどは別の国。ゲームでは同じ地域）。' },
    { id:'thai', name:'タイ王国', year:1939, kind:'reform', need:{ owns:['indochina'] }, late:40,
      hist:'1939年、国号をシャムからタイにかえた。' } ] },
  island: { start:'島々のクニグニ', steps:[
    { id:'srivijaya', name:'シュリーヴィジャヤ', year:670, kind:'appear', reviveIn:['nusantara'],
      hist:'7世紀後半、スマトラ島のシュリーヴィジャヤが海の交易で栄えた（年は要確認）。' },
    { id:'majapahit', name:'マジャパヒト王国', year:1293, kind:'civil', reviveIn:['nusantara'],
      hist:'1293年、ジャワ島にマジャパヒト王国がおこった。' },
    { id:'indonesia', name:'インドネシア', year:1945, kind:'revolution', reviveIn:['nusantara'], late:40, major:true,
      hist:'1945年にインドネシアが独立を宣言し、1949年にオランダが認めた。' } ] },

  // ---------- アフリカ ----------
  egypt_k: { start:'エジプトの王国', steps:[
    { id:'ptolemy', name:'プトレマイオス朝', year:-305, kind:'appear', reviveIn:['egypt'],
      hist:'アレクサンドロス大王の死後、部下のプトレマイオスがエジプトの王になった（前305年）。' },
    { id:'fatimid', name:'ファーティマ朝', year:969, kind:'civil', reviveIn:['egypt'],
      hist:'909年に北アフリカでおこったファーティマ朝が、969年にエジプトを征服してカイロを築いた。' },
    { id:'ayyubid', name:'アイユーブ朝', year:1171, kind:'civil', reviveIn:['egypt'],
      hist:'1171年、サラーフ・アッディーン（サラディン）がアイユーブ朝を開いた。' },
    { id:'mamluk', name:'マムルーク朝', year:1250, kind:'civil', reviveIn:['egypt'],
      hist:'1250年、軍人（マムルーク）たちがマムルーク朝を開いた。' },
    { id:'alid', name:'ムハンマド・アリー朝', year:1805, kind:'civil', reviveIn:['egypt'],
      hist:'1805年、ムハンマド・アリーがエジプトの総督になり、王朝を開いた。' },
    { id:'republic', name:'エジプト共和国', year:1953, kind:'revolution', reviveIn:['egypt'], late:40,
      hist:'1952年の革命で王政がたおれ、1953年に共和国になった。' } ] },
  ethiopia: { start:'ヌビアのクニグニ', steps:[
    { id:'meroe', name:'メロエ王国（クシュ）', year:-300, kind:'appear', reviveIn:['nubia'],
      hist:'前300年ごろ、ナイル川の上流でクシュの王国がメロエを都にした（年代は要確認）。' },
    { id:'aksum', name:'アクスム王国', year:100, kind:'civil', reviveIn:['nubia'],
      hist:'1世紀ごろ、エチオピア高原にアクスム王国がおこり、紅海の交易で栄えた（年代は要確認）。' },
    { id:'solomonic', name:'エチオピア帝国', year:1270, kind:'civil', reviveIn:['nubia'],
      hist:'1270年、ソロモン朝のエチオピア帝国が始まった。' } ] },
  maghreb: { start:'ベルベル人の部族', steps:[
    { id:'almoravid', name:'ムラービト朝', year:1056, kind:'appear', reviveIn:['maghreb', 'sahel'],
      hist:'1056年ごろ、ベルベル人のムラービト朝がおこった（年は要確認）。' },
    { id:'almohad', name:'ムワッヒド朝', year:1130, kind:'civil', reviveIn:['maghreb'],
      hist:'12世紀前半、ムワッヒド朝がおこり、ムラービト朝にかわった（年は要確認）。' },
    { id:'morocco', name:'モロッコ', year:1956, kind:'revolution', reviveIn:['maghreb'], late:40,
      hist:'1956年、モロッコがフランスから独立した（アルジェリアの独立は1962年。ゲームでは同じ地域）。' } ] },
  sahel: { start:'西アフリカのクニグニ', steps:[
    { id:'ghana', name:'ガーナ王国', year:750, kind:'appear', reviveIn:['sahel'],
      hist:'8世紀ごろ、サハラ砂漠の南でガーナ王国が金の交易で栄えた（年代は要確認）。' },
    { id:'mali', name:'マリ帝国', year:1235, kind:'civil', reviveIn:['sahel'], major:true,
      hist:'1235年ごろ、スンジャタ・ケイタがマリ帝国を開いた（年は要確認）。' },
    { id:'songhai', name:'ソンガイ帝国', year:1464, kind:'civil', reviveIn:['sahel'],
      hist:'1464年ごろ、ソンニ・アリのもとでソンガイ帝国が大きくなった（年は要確認）。' },
    { id:'nigeria', name:'ナイジェリア', year:1960, kind:'revolution', reviveIn:['sahel'], late:40,
      hist:'1960年、ナイジェリアがイギリスから独立した（この年は多くのアフリカの国が独立した）。' } ] },
  swahili: { start:'東アフリカのクニグニ', steps:[
    { id:'kilwa', name:'キルワ王国', year:960, kind:'appear', reviveIn:['east_africa'],
      hist:'10世紀ごろ、東アフリカの海岸にキルワなどの交易都市が栄えた（年代は要確認）。' },
    { id:'tanzania', name:'タンザニア', year:1964, kind:'revolution', reviveIn:['east_africa'], late:40,
      hist:'1961年にタンガニーカが独立し、1964年にザンジバルと合わさってタンザニアになった（ケニアなどは別の国）。' } ] },
  kongo: { start:'中南部アフリカのクニグニ', steps:[
    { id:'kongo', name:'コンゴ王国', year:1390, kind:'appear', reviveIn:['south_africa'],
      hist:'14世紀の終わりごろ、コンゴ川の下流にコンゴ王国がおこった（年代は要確認）。' },
    { id:'drc', name:'コンゴ', year:1960, kind:'revolution', reviveIn:['south_africa'], late:40,
      hist:'1960年、コンゴ（今のコンゴ民主共和国）がベルギーから独立した。' } ] },

  // ---------- アメリカ・オセアニア ----------
  meso: { start:'メソアメリカのクニグニ', steps:[
    { id:'maya', name:'マヤの都市国家', year:250, kind:'appear', reviveIn:['mesoamerica'],
      hist:'3世紀ごろから、マヤの都市国家が栄えた（古典期。年代は要確認）。' },
    { id:'toltec', name:'トルテカ', year:950, kind:'civil', reviveIn:['mesoamerica'],
      hist:'10世紀ごろ、メキシコ中央高原でトルテカが力をもった（年代は要確認）。' },
    { id:'aztec', name:'アステカ王国', year:1428, kind:'civil', reviveIn:['mesoamerica'], major:true,
      hist:'1428年、テノチティトランを中心にアステカの三都市同盟ができた。' },
    { id:'mexico', name:'メキシコ', year:1821, kind:'revolution', reviveIn:['mesoamerica'], major:true,
      hist:'1821年、メキシコがスペインから独立した。' } ] },
  andes: { start:'南アメリカのクニグニ', steps:[
    { id:'inca', name:'インカ帝国', year:1438, kind:'appear', reviveIn:['andes'], major:true,
      hist:'1438年ごろ、パチャクテクのもとでインカ帝国が大きくなった（年は要確認）。' },
    { id:'brazil', name:'ブラジル帝国', year:1822, kind:'revolution', reviveIn:['andes'],
      hist:'1822年、ブラジルがポルトガルから独立した（ほかの国々も19世紀前半に独立した。ゲームでは同じ地域）。' },
    { id:'republic', name:'ブラジル連邦共和国', year:1889, kind:'revolution', reviveIn:['andes'],
      hist:'1889年、ブラジルは帝政をやめて共和国になった。' } ] },
  usa: { start:'北アメリカの植民地', steps:[
    { id:'usa', name:'アメリカ合衆国', year:1776, kind:'appear', reviveIn:['n_america'], major:true,
      hist:'1776年、北アメリカの13植民地がイギリスからの独立を宣言した。' } ] },
  australia: { start:'オセアニアの植民地', steps:[
    { id:'australia', name:'オーストラリア', year:1901, kind:'appear', reviveIn:['oceania'], late:40,
      hist:'1901年、6つの植民地が合わさってオーストラリア連邦ができた。' } ] },

  // ---------- 独立のための勢力（anytime：独立運動が実を結べば、いつでも独立できる） ----------
  levant_s: { start:'フェニキアの都市国家', anytime:true, steps:[
    { id:'syria', name:'シリア', year:1946, kind:'revolution', reviveIn:['levant'], late:40,
      hist:'1946年、シリアがフランスの委任統治から独立した（レバノン・ヨルダン・イスラエルなども同じ地域）。' } ] },
  mesopot_s: { start:'バビロニア', anytime:true, steps:[
    { id:'iraq', name:'イラク', year:1932, kind:'revolution', reviveIn:['mesopot'], late:40,
      hist:'1932年、イラク王国がイギリスの委任統治から独立した。' } ] },
  kazakh: { start:'草原の遊牧民', anytime:true, steps:[
    { id:'khanate', name:'カザフ・ハン国', year:1465, kind:'appear', reviveIn:['steppe_w'],
      hist:'15世紀なかごろ、カザフの人々がカザフ・ハン国をつくった（年は要確認）。' },
    { id:'kazakhstan', name:'カザフスタン', year:1991, kind:'revolution', reviveIn:['steppe_w'], late:30,
      hist:'1991年、ソ連の解体のなかでカザフスタンが独立した。' } ] },
  tarim_s: { start:'オアシスの都市国家', anytime:true, steps:[
    { id:'karakhanid', name:'カラハン朝', year:940, kind:'appear', reviveIn:['tarim', 'steppe_w'],
      hist:'10世紀なかごろ、トルコ系のカラハン朝が中央アジア東部を治めた（年は要確認）。' } ] },
  // 華南は、中国の勢力が弱いときだけ分かれる（三国時代の呉・南宋など）。独立運動でも分かれる
  south_china: { start:'楚', anytime:true, steps:[
    { id:'wu', name:'呉（三国時代）', year:222, kind:'civil', reviveIn:['china_s'],
      hist:'222年、孫権が長江の南で呉を建てた（三国時代）。' },
    { id:'southern_song', name:'南宋', year:1127, kind:'civil', reviveIn:['china_s'],
      hist:'1127年、宋は金に華北を奪われ、長江の南で南宋として続いた。' } ] },
  emishi: { start:'蝦夷（えみし）の人々', anytime:true, steps:[
    { id:'fujiwara', name:'奥州藤原氏', year:1087, kind:'appear', reviveIn:['japan_e'], late:60,
      hist:'1087年の後三年の役のあと、東北地方で奥州藤原氏が力をもった（約100年続いた）。' } ] },
  indus_s: { start:'ガンダーラ', anytime:true, steps:[
    { id:'pakistan', name:'パキスタン', year:1947, kind:'revolution', reviveIn:['indus'], late:40,
      hist:'1947年、パキスタンがインドと分かれて独立した。' } ] },
  siberia_s: { start:'シベリアの諸民族', anytime:true, steps:[] }
};
