// OPEN WORLD HUNTERS — バランス設定（サーバーとクライアントの両方で読む）
// 価格・効果時間・速度などはここだけ変えれば全体に反映される。

export const CONFIG = {
  minPlayers: 5,
  maxPlayers: 10,
  matchMinutesOptions: [15, 18, 20],
  soloMinutesOptions: [5, 10, 15],   // ひとりで遊ぶ時は短い試合も選べる
  defaultMatchMinutes: 15,
  countdownSec: 5,            // 試合開始前のカウントダウン（全員停止）
  resultSec: 25,              // リザルト表示後ロビーへ戻るまで

  // 鬼の人数：7人以上で2人（それ未満は1人）。ホストが変更可
  huntersFor(n) { return n >= 7 ? 2 : 1; },

  // 捕獲
  catchRange: 2.5,            // m（逃走者の体の中心どうし）
  catchVehicleBonus: 1.6,     // 逃走者が車両に乗っている時は車体の大きさ分だけ距離を足す
  catchCooldown: 5,           // 秒（捕獲成功・シールドで防がれた時）
  catchMissCooldown: 1.5,     // 範囲内に誰もいない空振りの時
  catchLagTolerance: 0.35,    // 通信遅延の分だけ少し許す（m）
  shieldInvuln: 2.5,          // シールドが発動した後の無敵時間

  // 移動（m/秒）
  walkSpeed: 5.2,            // 普通に歩く（小走り）
  runSpeed: 9.6,             // ダッシュ
  hunterSpeedMul: 1.05,
  swimSpeed: 2.6,
  jumpVel: 7.8,
  gravity: 24,
  staminaMax: 100,
  staminaDrain: 7.5,          // ダッシュ中 /秒（満タンから約13秒走れる）
  staminaRegen: 16,           // 歩き・停止中 /秒（歩いている時は7割）
  playerRadius: 0.45,

  // 乗り物
  vehicles: {
    bike:    { name: '自転車',         max: 13, accel: 7,  turn: 2.6, len: 1.8, wid: 0.6, color: 0x2b8cff, water: false, catchBonus: 0.6 },
    compact: { name: 'コンパクトカー', max: 25, accel: 9,  turn: 1.9, len: 3.8, wid: 1.8, color: 0xf2c94c, water: false, catchBonus: 1.6 },
    sports:  { name: 'スポーツカー',   max: 36, accel: 14, turn: 1.9, len: 4.3, wid: 1.9, color: 0xe63946, water: false, catchBonus: 1.6 },
    suv:     { name: 'SUV',            max: 27, accel: 9,  turn: 1.6, len: 4.8, wid: 2.1, color: 0x2a9d8f, water: false, catchBonus: 1.8 },
    bus:     { name: 'バス',           max: 18, accel: 5,  turn: 1.1, len: 10,  wid: 2.6, color: 0xff8c42, water: false, catchBonus: 2.2 },
    boat:    { name: 'ボート',         max: 22, accel: 8,  turn: 1.4, len: 4.5, wid: 2.0, color: 0xffffff, water: true,  catchBonus: 1.8 },
    police:  { name: 'パトカー',       max: 37, accel: 13, turn: 1.9, len: 4.4, wid: 1.9, color: 0xffffff, water: false, catchBonus: 1.6, role: 'hunter' },
    scooter: { name: 'スクーター',     max: 19, accel: 9,  turn: 2.4, len: 1.9, wid: 0.7, color: 0xff5ca8, water: false, catchBonus: 0.6 },
    skate:   { name: 'スケボー',       max: 11, accel: 6,  turn: 3.0, len: 0.9, wid: 0.3, color: 0x7c4dff, water: false, catchBonus: 0.3 },
    jetski:  { name: '水上バイク',     max: 28, accel: 11, turn: 2.0, len: 2.8, wid: 1.1, color: 0xffd600, water: true,  catchBonus: 0.8 },
    kart:    { name: 'ゴーカート',     max: 24, accel: 15, turn: 2.8, len: 1.9, wid: 1.2, color: 0x00c853, water: false, catchBonus: 0.8 },
    tractor: { name: 'トラクター',     max: 14, accel: 6,  turn: 1.6, len: 3.2, wid: 1.8, color: 0x2e7d32, water: false, catchBonus: 1.4 },
    cart:    { name: '空港カート',     max: 17, accel: 8,  turn: 2.2, len: 2.6, wid: 1.4, color: 0xffb300, water: false, catchBonus: 1.0 },
  },
  randomVehicleCount: 150,    // 固定配置に加えて毎試合ランダムに置く台数

  // お金
  moneyTypes: [
    { id: 'coin',   name: '小銭袋',     value: 100,  weight: 50, color: 0xd9a441 },
    { id: 'wallet', name: '普通の財布', value: 250,  weight: 30, color: 0x8b5a2b },
    { id: 'cash',   name: '現金袋',     value: 500,  weight: 14, color: 0x3fae5a },
    { id: 'safe',   name: 'レア金庫',   value: 1000, weight: 5,  color: 0x7a7f87 },
    { id: 'chest',  name: '特別宝箱',   value: 2000, weight: 1,  color: 0xb54bd6 },
  ],
  moneyCount: 900,            // ワールドに同時に置かれる数
  moneyRespawnSec: 4,         // 拾われた分をこの間隔で1つずつ補充
  pickupRange: 3.0,

  // 交換所
  inventoryMax: 5,
  shopRange: 7,
  randomShopCount: 5,
  items: {
    speed:    { name: 'スピードドリンク', price: 500,  roles: ['runner', 'hunter'], dur: 15, desc: '15秒間 移動速度+35%', icon: '⚡' },
    stamina:  { name: 'スタミナドリンク', price: 300,  roles: ['runner'],           dur: 0,  desc: 'スタミナ全回復', icon: '🥤' },
    stamina_h:{ name: 'スタミナ回復',     price: 300,  roles: ['hunter'],           dur: 0,  desc: 'スタミナ全回復', icon: '🥤' },
    radar:    { name: 'レーダー',         price: 700,  roles: ['runner'],           dur: 30, desc: '30秒間 一番近い鬼との距離を表示', icon: '📡' },
    smoke:    { name: 'スモークボム',     price: 800,  roles: ['runner'],           dur: 14, desc: 'その場に煙。中にいる逃走者は鬼のマップから消える', icon: '💨' },
    shield:   { name: 'シールド',         price: 1200, roles: ['runner'],           dur: 0,  desc: '1回だけ捕獲を防ぐ（持っているだけで自動発動）', icon: '🛡️' },
    warp:     { name: 'ワープチケット',   price: 2000, roles: ['runner'],           dur: 0,  desc: '各街の転送施設へ瞬間移動', icon: '🌀' },
    scanner:  { name: '高性能スキャナー', price: 1000, roles: ['hunter'],           dur: 25, desc: '25秒間 全逃走者の位置をリアルタイム表示', icon: '🛰️' },
  },
  speedBoostMul: 1.35,
  smokeRadius: 13,

  // 位置情報
  hunterPingSec: 10,          // 鬼のミニマップの逃走者位置は10秒ごとに更新（スキャナー中はリアルタイム）
  viewRange: 220,             // 3Dで他プレイヤーが見える距離（これより遠い位置は送らない）

  // ランダムイベント
  eventEverySec: [100, 150],
  cheerCooldown: 8,
  cheerStamina: 15,

  tickHz: 20,

  // 遊び
  climbSpeed: 3.2,            // はしご
  trampVel: 15,               // トランポリンで跳ねる速さ（約5.6m）
  slideAccel: 16,             // すべり台
  maxHeight: 60,              // サーバーが受け付ける高さの上限（屋上など）
  crateRespawnSec: 50,
  crateRewards: [             // 木箱を壊した時（重み）
    { hc: 0, w: 20 }, { hc: 100, w: 45 }, { hc: 250, w: 25 }, { hc: 500, w: 10 },
  ],
  hideMaxSec: 40,             // 隠れていられる長さ（そのあと自動で出る）
  emoteCooldown: 1.2,
  chatCooldown: 1.5,
};

// 着ぐるみ（見た目だけ。性能は同じ）
export const COSTUMES = [
  { id: 'kid',     name: 'ふつうの子', icon: '🧒' },
  { id: 'cat',     name: 'ネコ',       icon: '🐱' },
  { id: 'panda',   name: 'パンダ',     icon: '🐼' },
  { id: 'bear',    name: 'クマ',       icon: '🐻' },
  { id: 'bunny',   name: 'ウサギ',     icon: '🐰' },
  { id: 'penguin', name: 'ペンギン',   icon: '🐧' },
  { id: 'frog',    name: 'カエル',     icon: '🐸' },
  { id: 'dino',    name: 'きょうりゅう', icon: '🦖' },
  { id: 'melon',   name: 'スイカ',     icon: '🍉' },
  { id: 'robot',   name: 'ロボット',   icon: '🤖' },
  { id: 'ninja',   name: 'ニンジャ',   icon: '🥷' },
  { id: 'ghost',   name: 'おばけ',     icon: '👻' },
];
export const COSTUME_IDS = COSTUMES.map(c => c.id);

// エモート（ポーズ）と定型文
export const EMOTES = [
  { id: 'wave',  name: '手をふる', icon: '👋', dur: 2.0 },
  { id: 'dance', name: 'おどる',   icon: '💃', dur: 4.0 },
  { id: 'taunt', name: 'あっかんべー', icon: '😜', dur: 2.0 },
  { id: 'clap',  name: '拍手',     icon: '👏', dur: 2.0 },
  { id: 'sit',   name: 'すわる',   icon: '🪑', dur: 6.0 },
  { id: 'cheer', name: 'バンザイ', icon: '🙌', dur: 2.0 },
];
export const PHRASES = ['こっち！', '助けて！', '鬼が来た！', '逃げろ！', 'ありがとう', 'ナイス！', 'ここに隠れよう', 'お金あるよ', 'よろしく！', 'またね！'];

export const ROLE_NAME = { hunter: '鬼', runner: '逃走者' };
