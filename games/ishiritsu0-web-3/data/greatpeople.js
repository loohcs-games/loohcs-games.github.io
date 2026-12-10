// ===== 偉人（src/greatpeople.js が使う） =====
// 史実の年ごろ、生まれた地域（regions の上から順に、持ち主のいる地域）を治めている国に現れる。
// その地域を別の国が治めていれば、史実とちがう国に生まれる（プレイヤーが地域を取れば、自国に生まれる）。
// 現れてから years 年たつと、世を去る。お金を払って、ほかの国から招くこともできる（右画面の「偉人」）。
//
// ◆1人の書き方
//   id      : 名前（英数字）       name : 画面に出る名前
//   type    : general=将軍（戦いに強い） thinker=思想家（文化・思想が広がる） inventor=発明家・学者（技術が進む）
//             statesman=政治家（安定度・経済が上がる）
//   year    : 史実で活躍しはじめた年ごろ（マイナスは紀元前）   years : 活躍する年数（この年数でいなくなる）
//   regions : 生まれる地域（上から順に、持ち主のいる地域を選ぶ）   faction : 史実の勢力（nations.js の id）
//   power   : 効き目の強さ（1がふつう。下の types の値にかける）
//   need    : 現れる条件（書いてあれば）。tech:'paper' ＝ その地域の持ち主がその技術を持っている、fn:function(s){..}
//   hist    : 史実の説明（年代や事がらに自信がないものは「要確認」）
var RK = window.RK = window.RK || {};
RK.DATA = RK.DATA || {};

RK.DATA.greatTypes = {
  general:   { name:'将軍',       icon:'⚔', attack:0.3, defend:0.15, desc:'攻めるときの力 +30%・守るときの力 +15%（いちばん強い将軍1人ぶん）' },
  thinker:   { name:'思想家',     icon:'📜', culture:3, unrest:8, stab:0.15, desc:'文化 +3・全地域の独立の気運 −8・安定度 +0.15（25年あたり）' },
  inventor:  { name:'発明家・学者', icon:'💡', research:0.6, desc:'研究1回ぶんの0.6倍のポイントが、25年ごとに自動で入る' },
  statesman: { name:'政治家',     icon:'🏛', stab:0.4, econ:0.1, desc:'安定度 +0.4（25年あたり）・経済 +10%' }
};

RK.DATA.greatOptions = {
  early: 30,          // 史実の年の何年前から現れうるか
  late: 50,           // 何年後まで待つか（過ぎると「この世界には現れなかった」）
  chance: 0.7,        // その期間のターンに現れる確率（25年あたり）
  inviteCost: 0.4,    // 招く値段 ＝ 経済 × この数 × power（最低 inviteMin）
  inviteMin: 10,
  inviteBase: 0.45,   // 招きに応じる確率 ＝ この数 ＋ 関係の良さ÷200（いまいる国との関係の良さ）。戦争中の国からは招けない
  inviteOpinion: 10   // 招かれた偉人のいた国との関係の良さが、これだけ下がる
};

RK.DATA.greatPeople = [
  // ---- 古代 ----
  { id:'confucius', name:'孔子', type:'thinker', year:-520, years:40, regions:['china_n'], faction:'han', power:1.5,
    hist:'前551〜前479年。魯の国の人で、のちの儒教のもとになる教えを説いた。' },
  { id:'buddha', name:'ブッダ（ガウタマ・シッダールタ）', type:'thinker', year:-490, years:40, regions:['ganges'], faction:'maurya', power:1.5,
    hist:'前5世紀ごろの人。悟りを開き、仏教を説いた（生まれた年には諸説あり、要確認）。' },
  { id:'aristotle', name:'アリストテレス', type:'thinker', year:-350, years:30, regions:['greece'], faction:'greek', power:1.2,
    hist:'前384〜前322年。プラトンに学んだ哲学者で、多くの学問の土台をつくった。' },
  { id:'alexander', name:'アレクサンドロス大王', type:'general', year:-336, years:15, regions:['greece'], faction:'greek', power:1.5,
    hist:'前336年にマケドニア王となり、ペルシアを倒してインダス川まで遠征した（前323年に死去）。' },
  { id:'ashoka', name:'アショーカ王', type:'statesman', year:-268, years:35, regions:['ganges'], faction:'maurya', power:1.2,
    hist:'前268年ごろ即位したマウリヤ朝の王。仏教を保護し、各地に詔勅を刻ませた（年代は要確認）。' },
  { id:'shihuangdi', name:'始皇帝', type:'statesman', year:-246, years:35, regions:['china_n'], faction:'han', power:1.3,
    hist:'前246年に秦王となり、前221年に中国を統一して、文字・貨幣・度量衡をそろえた。' },
  { id:'hannibal', name:'ハンニバル', type:'general', year:-221, years:25, regions:['africa', 'hispania'], faction:'carthage', power:1.4,
    hist:'カルタゴの将軍。前218年にアルプスをこえてイタリアに攻め込んだ。' },
  { id:'caesar', name:'カエサル', type:'general', year:-60, years:16, regions:['italia'], faction:'rome', power:1.4,
    hist:'ガリアを征服し、ローマの権力をにぎったが、前44年に暗殺された。' },
  { id:'augustus', name:'アウグストゥス', type:'statesman', year:-27, years:40, regions:['italia'], faction:'rome', power:1.4,
    hist:'前27年に初代のローマ皇帝となり、「ローマの平和」の時代を開いた。' },
  { id:'cailun', name:'蔡倫', type:'inventor', year:105, years:20, regions:['china_n', 'china_s'], faction:'han', power:1.2,
    hist:'後漢の役人。105年に紙を改良して皇帝に献上したとされる（要確認）。' },
  { id:'zhuge', name:'諸葛亮', type:'general', year:207, years:27, regions:['china_s', 'china_n'], faction:'han', power:1.1,
    hist:'三国時代の蜀の宰相。すぐれた知略で知られる（207年ごろ劉備に仕え、234年に死去）。' },
  // ---- 中世 ----
  { id:'shotoku', name:'聖徳太子（厩戸王）', type:'statesman', year:593, years:30, regions:['japan_w'], faction:'japan', power:1.1,
    hist:'593年ごろから推古天皇のもとで政治に関わり、十七条の憲法をつくったとされる（どこまで本人によるかは諸説あり、要確認）。' },
  { id:'muhammad', name:'ムハンマド', type:'thinker', year:610, years:22, regions:['arabia'], faction:'arab', power:1.5,
    hist:'610年ごろから教えを説き、イスラームを開いた（632年に死去）。' },
  { id:'xuanzang', name:'玄奘', type:'thinker', year:629, years:35, regions:['china_n'], faction:'han', power:1.0,
    hist:'唐の僧。629年にインドへ旅立ち、多くの仏典を持ち帰って翻訳した。' },
  { id:'charlemagne', name:'カール大帝', type:'general', year:768, years:46, regions:['gallia', 'germania'], faction:'gaul', power:1.3,
    hist:'768年にフランク王となり、西ヨーロッパの大部分を治めた（800年にローマ皇帝の冠を受けた）。' },
  { id:'avicenna', name:'イブン・シーナー', type:'inventor', year:1000, years:37, regions:['khorasan', 'persia'], faction:'persia', power:1.2,
    hist:'中央アジア生まれの医学者・哲学者。『医学典範』を書いた（980〜1037年）。' },
  { id:'genghis', name:'チンギス・カン', type:'general', year:1206, years:21, regions:['mongolia'], faction:'mongol', power:1.6,
    hist:'1206年にモンゴルの諸部族をまとめ、大帝国のもとを築いた（1227年に死去）。' },
  { id:'zhenghe', name:'鄭和', type:'statesman', year:1405, years:28, regions:['china_s', 'china_n'], faction:'han', power:1.0,
    hist:'明の武将。1405年から7回、大艦隊を率いて東南アジア・インド洋・アフリカ東岸まで航海した。' },
  { id:'gutenberg', name:'グーテンベルク', type:'inventor', year:1440, years:28, regions:['germania'], faction:'german', power:1.3, need:{ tech:'paper' },
    hist:'1440年代に活版印刷を実用化した（年代は要確認）。' },
  { id:'leonardo', name:'レオナルド・ダ・ヴィンチ', type:'inventor', year:1480, years:39, regions:['italia'], faction:'rome', power:1.2,
    hist:'ルネサンスの芸術家・科学者。「モナ・リザ」を描き、多くの発明のスケッチを残した（1519年に死去）。' },
  { id:'suleiman', name:'スレイマン1世', type:'statesman', year:1520, years:46, regions:['anatolia'], faction:'turk', power:1.2,
    hist:'1520年に即位したオスマン帝国のスルタン。帝国のいちばん栄えた時代を築いた。' },
  { id:'akbar', name:'アクバル', type:'statesman', year:1556, years:49, regions:['ganges', 'indus'], faction:'maurya', power:1.2,
    hist:'1556年に即位したムガル帝国の皇帝。宗教の違う人々をまとめる政治を行った。' },
  { id:'nobunaga', name:'織田信長', type:'general', year:1560, years:22, regions:['japan_w', 'japan_e'], faction:'japan', power:1.3,
    hist:'1560年の桶狭間の戦いで力をのばし、天下統一を進めたが、1582年に本能寺の変でたおれた。' },
  { id:'galileo', name:'ガリレオ・ガリレイ', type:'inventor', year:1600, years:42, regions:['italia'], faction:'rome', power:1.3,
    hist:'望遠鏡で天体を観測し、実験と数学で自然を調べる方法を広めた（1642年に死去）。' },
  { id:'newton', name:'ニュートン', type:'inventor', year:1680, years:47, regions:['britannia'], faction:'england', power:1.5,
    hist:'1687年に『プリンキピア』を出し、万有引力の法則などを示した。' },
  { id:'peter', name:'ピョートル大帝', type:'statesman', year:1689, years:36, regions:['rus'], faction:'russia', power:1.2,
    hist:'1689年から実権をにぎり、ロシアの近代化を進めた（1725年に死去）。' },
  // ---- 近世〜近代 ----
  { id:'watt', name:'ジェームズ・ワット', type:'inventor', year:1765, years:35, regions:['britannia'], faction:'england', power:1.3, need:{ tech:'science' },
    hist:'蒸気機関を大きく改良し、1769年に特許を取った。' },
  { id:'washington', name:'ジョージ・ワシントン', type:'statesman', year:1775, years:24, regions:['n_america'], faction:'usa', power:1.2,
    hist:'独立戦争で植民地軍を率い、1789年に初代アメリカ合衆国大統領となった。' },
  { id:'napoleon', name:'ナポレオン', type:'general', year:1796, years:19, regions:['gallia'], faction:'gaul', power:1.6,
    hist:'1796年のイタリア遠征で名を上げ、1804年にフランス皇帝となった（1815年に退位）。' },
  { id:'darwin', name:'ダーウィン', type:'inventor', year:1838, years:44, regions:['britannia'], faction:'england', power:1.2,
    hist:'ビーグル号の航海で調べたことをもとに、1859年に『種の起源』を出した。' },
  { id:'lincoln', name:'リンカン', type:'statesman', year:1861, years:5, regions:['n_america'], faction:'usa', power:1.2,
    hist:'1861年にアメリカ合衆国大統領となり、南北戦争を戦い、奴隷解放宣言を出した（1865年に暗殺）。' },
  { id:'fukuzawa', name:'福沢諭吉', type:'thinker', year:1860, years:41, regions:['japan_w', 'japan_e'], faction:'japan', power:1.1,
    hist:'『学問のすゝめ』などで、西洋の考え方や学問の大切さを広めた。' },
  { id:'edison', name:'エジソン', type:'inventor', year:1876, years:55, regions:['n_america'], faction:'usa', power:1.3,
    hist:'電球・蓄音機などを実用化し、発電と送電の仕組みも広めた。' },
  { id:'curie', name:'マリー・キュリー', type:'inventor', year:1898, years:36, regions:['gallia', 'germania'], faction:'gaul', power:1.2,
    hist:'ポーランド生まれでフランスで研究した科学者。放射能の研究でノーベル賞を2度受けた。' },
  { id:'einstein', name:'アインシュタイン', type:'inventor', year:1905, years:50, regions:['germania'], faction:'german', power:1.5,
    hist:'1905年に特殊相対性理論などを発表し、物理学を大きく変えた。' },
  { id:'sunyatsen', name:'孫文', type:'statesman', year:1905, years:20, regions:['china_s', 'china_n'], faction:'han', power:1.1,
    hist:'中国同盟会をつくり、辛亥革命ののち中華民国の臨時大総統となった（1925年に死去）。' },
  { id:'gandhi', name:'ガンディー', type:'thinker', year:1915, years:33, regions:['ganges', 'deccan'], faction:'maurya', power:1.4,
    hist:'非暴力・不服従の運動で、インドの独立運動を導いた（1948年に死去）。' },
  { id:'turing', name:'アラン・チューリング', type:'inventor', year:1936, years:18, regions:['britannia'], faction:'england', power:1.1,
    hist:'1936年にコンピューターの理論的なもとになる考え（チューリング機械）を発表した。' },
  { id:'mandela', name:'ネルソン・マンデラ', type:'statesman', year:1990, years:23, regions:['south_africa'], faction:'kongo', power:1.2,
    hist:'人種隔離政策（アパルトヘイト）に反対し、1994年に南アフリカ共和国の大統領となった。' }
];
