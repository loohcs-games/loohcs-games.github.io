// ===== 兵器と建物（国庫のお金で買う） =====
// 技術は「その兵器を作れるようになる」だけ。実際に持つには、国庫のお金で買う。
// 技術がなくても、その兵器を持っている国から輸入できる（値段は importMult 倍。戦争中・関係の悪い国からは買えない）。
//
// ◆兵器
//   id      : 名前（英数字）       name : 画面に出る名前      icon : 絵文字
//   kind    : land（陸）/ sea（海。海峡や海をこえて攻めるときに強くなる）/ air（空）
//   atk     : 攻撃力（1部隊あたり）  def : 防御力（1部隊あたり）
//   price   : 1部隊の値段（国庫のお金）  upkeep : 1部隊の維持費（25年あたり）
//   tech    : 作るのに必要な技術（data/techs.js の id。2つ以上なら配列。なければ null）
//   draft   : true なら「兵を集める（徴兵）」で集まる兵（いちばん新しいものが選ばれる）
//   port    : true なら、港（建物）を1つ以上持っていないと買えない
//   siege   : true なら、攻めるときに都市・城壁の守りを減らせる（data/battle.js の siegePower）
// ※数値はゲームのための目安。時代の順に強く・高くなるようにしている
var RK = window.RK = window.RK || {};
RK.DATA = RK.DATA || {};

RK.DATA.weapons = [
  { id:'spear',      name:'槍の歩兵',           icon:'🗡', kind:'land', atk:1,   def:1.2, price:2,   upkeep:0.25, tech:null, draft:true },
  { id:'archer',     name:'弓兵',               icon:'🏹', kind:'land', atk:1.2, def:1.6, price:3,   upkeep:0.35, tech:null },
  { id:'hoplite',    name:'鉄の武器の歩兵',     icon:'⚔', kind:'land', atk:1.8, def:2.2, price:4,   upkeep:0.45, tech:'iron', draft:true },
  { id:'cavalry',    name:'騎兵',               icon:'🐎', kind:'land', atk:3,   def:1.6, price:7,   upkeep:0.9,  tech:'horse' },
  { id:'siege',      name:'攻城兵器',           icon:'🪨', kind:'land', atk:4,   def:0.6, price:9,   upkeep:1.0,  tech:'engineering', siege:true },
  { id:'galley',     name:'軍船（ガレー船）',   icon:'⛵', kind:'sea',  atk:1.5, def:1.5, price:6,   upkeep:0.7,  tech:'engineering', port:true },
  { id:'musket',     name:'鉄砲兵',             icon:'🔫', kind:'land', atk:5,   def:5,   price:10,  upkeep:1.2,  tech:'firearms', draft:true },
  { id:'cannon',     name:'大砲',               icon:'💣', kind:'land', atk:9,   def:4,   price:18,  upkeep:2,    tech:['gunpowder', 'engineering'], siege:true },
  { id:'shipline',   name:'戦列艦',             icon:'🚢', kind:'sea',  atk:8,   def:8,   price:25,  upkeep:3,    tech:['navigation', 'firearms'], port:true },
  { id:'rifle',      name:'小銃の歩兵（近代の歩兵）', icon:'🪖', kind:'land', atk:12, def:14, price:20, upkeep:2.2, tech:'railway', draft:true },
  { id:'battleship', name:'軍艦（蒸気船）',     icon:'⚓', kind:'sea',  atk:20,  def:20,  price:60,  upkeep:6,    tech:['steam', 'factory'], port:true },
  { id:'tank',       name:'戦車',               icon:'🛡', kind:'land', atk:35,  def:25,  price:90,  upkeep:9,    tech:'engine' },
  { id:'fighter',    name:'戦闘機',             icon:'✈', kind:'air',  atk:45,  def:35,  price:130, upkeep:13,   tech:'aviation', siege:true }
];

// ◆建物（地域ごと。国庫のお金 ＋ 行動ポイント1 でつくる）
//   max   : いちばん高いレベル   price : レベル1の値段（レベルが上がるほど、地域の開発度が高いほど高くなる）
//   値段 ＝ price ×（いまのレベル＋1）×（1 ＋ config.js の bldDevMult × 地域の開発度）
RK.DATA.buildings = [
  { id:'wall',   name:'城壁',       icon:'🧱', max:3, price:6,
    desc:'この地域の守り +25%（レベル1ごと）。' },
  { id:'port',   name:'港',         icon:'⚓', max:1, price:8,
    desc:'交易の収入が増える（港1つにつき +3%、最大 +30%）。軍船を買えるようになる。' },
  { id:'market', name:'市場',       icon:'🏪', max:3, price:8,
    desc:'この地域の収入 +15%（レベル1ごと）。' },
  { id:'school', name:'学校・大学', icon:'🎓', max:3, price:10,
    desc:'研究ポイント +3%（レベル1ごと。国全体で最大 +60%）。' }
];
