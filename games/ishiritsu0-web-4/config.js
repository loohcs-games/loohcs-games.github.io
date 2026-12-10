/* =====================================================================
   ここが「気持ちよさ」の調整ファイルです。
   数字を書きかえて、ブラウザを再読み込み（F5）すると反映されます。
   迷ったら、元の数字をメモしてから少しずつ変えてみてください。
   ===================================================================== */
const TUNING = {

  /* ---------- 音ぜんたい ---------- */
  audio: {
    volume: 0.35,       // はじめの音量（0〜1）。画面右上のスライダーでも変えられる
    toneCutoff: 3000,   // これより高い音をカット(Hz)。小さいほどこもって柔らかい
    pitchJitter: 0.14,  // 音の高さを毎回ずらす幅（0.14 = ±14%）
    gainJitter: 0.22,   // 音量を毎回ずらす幅
    lenJitter: 0.28,    // 音の長さを毎回ずらす幅
    fileVolume: 1.0     // sounds/ に置いた自分の音の音量
  },

  /* ---------- スマホの振動 ---------- */
  haptics: {
    enabled: true,      // false にすると振動なし
    strength: 1.0       // 振動の長さの倍率（0.5 で半分、2 で倍）
  },

  /* ---------- スライム ---------- */
  slime: {
    // 大きさ・粒の数
    size: 0.27,           // 大きさ（画面の短い辺に対する半径の割合）
    points: 48,           // 輪を作る点の数。多いとなめらかだが少し重い

    // ねっとり感
    damping: 5.5,         // 動きのブレーキ。大きい=ねっとり／小さい=ぷるぷる
    shapeRecoverSec: 1.2, // 元の丸い形にもどる時間（秒）。大きい=ゆっくり戻る
    areaRecoverSec: 0.10, // 大きさ（面積）を保つ速さ。小さい=ぎゅっと保つ
    edgeRecoverSec: 0.45, // ふちの長さをそろえる速さ
    smoothSec: 0.30,      // ふちをなめらかにする速さ（表面張力）
    stretchMax: 3.2,      // ふちがのびられる限界（元の長さの何倍か）。ちぎれない上限
    puff: 1.02,           // 面積の目標（1.0 = 最初の大きさ。大きいとふくらむ）

    // 触ったときの動き
    pressRadius: 1.9,     // 押したとき、まわりに影響する範囲（半径の倍数）
    pressSpeed: 1.6,     // 押したときの広がり方。大きい=ぐっとへこむ
    pressRampSec: 0.55,   // 押しっぱなしで最大の深さになるまでの時間（秒）
    slapPower: 2.6,       // 叩いたときの勢い（強く叩く＝これに強さをかける）
    slapSpeed: 1400,      // これより速くマウスが近づいたら「叩いた」(px/秒)
    grabReach: 0.30,      // ふちからこの距離（半径の倍数）以内で触るとつまめる
    grabSpread: 5,        // つまむとき、ふちの何個ぶんをつかむか（片側）
    grabSec: 0.045,       // 指についてくる速さ。小さい=ぴったり
    pinchPerSec: 0.55,    // つまんだ部分がしだいにすぼまる速さ（0 でなし）
    dimpleSec: 1.8,       // 指のあとが消えるまでの時間（秒）
    dimpleSize: 0.34,     // 指のあとの大きさ（半径の倍数）
    homeSec: 6.0,         // 画面の真ん中にゆっくり戻る時間（秒）
    maxSpeed: 14,         // 動きの速さの上限（半径/秒）。暴れすぎ防止

    // 色（見た目）
    colorLight: '#d9f7ec',
    colorMid:   '#98dcc8',
    colorDeep:  '#5fb0a6',

    // 音の高さ・長さ・大きさ
    sound: {
      pitchHigh: 640,     // 軽く触ったときの高さ(Hz)
      pitchLow: 135,      // 強く押したときの低さ(Hz)
      lenShort: 0.07,     // 軽い音の長さ（秒）
      lenLong: 0.24,      // 重い音の長さ（秒）
      gainLow: 0.30,      // 軽い音の大きさ
      gainHigh: 0.95,     // 強い音の大きさ
      noise: 0.35         // 「ぬちゃ」成分（ノイズ）の量
    },

    // 振動(ms)
    vibePress: 8,
    vibeSlap: 22,
    vibeRelease: 6,
    vibeSnap: 14
  },

  /* ---------- プチプチ ---------- */
  bubble: {
    cellSize: 0.14,       // 粒の間かく（画面の短い辺に対する割合）
    maxCols: 10,          // 横に並べる最大数
    maxRows: 10,          // 縦に並べる最大数
    popSec: 0.12,         // 押してから割れるまでの時間（秒）。大きい=じっくり押さないと割れない
    popStrengthMin: 0.75, // 割れる深さ（粒ごとにこの値〜1.0でばらつく）
    springK: 520,         // もどる硬さ。大きい=ぷるんと速く戻る
    springDamp: 11,       // ぷるぷるの止まり方。小さい=いつまでも揺れる
    dentDepth: 0.55,      // 押したときのへこみの深さ
    poppedDent: 0.3,      // 割れた粒のへこみの深さ（残る分）
    sound: {
      pitchHigh: 620,     // 軽く割ったときの高さ(Hz)
      pitchLow: 190,      // 強く割ったときの低さ(Hz)
      lenShort: 0.06, lenLong: 0.16,
      gainLow: 0.35, gainHigh: 0.9, noise: 0.2,
      prefix: 'bubble_'
    },
    vibePop: 12,
    colorLight: '#e7f1ff',
    colorEdge:  '#9db8e6'
  },

  /* ---------- 低反発スクイーズ ---------- */
  memory: {
    size: 0.28,            // 大きさ（画面の短い辺に対する半径の割合）
    points: 56,            // 輪を作る点の数
    squareness: 2.8,       // 形。2 = 丸、3〜4 = 角の丸い四角（食パンっぽい）
    damping: 8.0,          // 動きのブレーキ。大きい=ぷるぷるせず、すーっと戻る
    reboundSpeed: 0.07,    // 戻る速さ（半径/秒）。小さい=もっとゆっくり。一定の速さで膨らむ
    shapeRecoverSec: 6.0,  // 戻りの仕上げ（大きい=最後までじわじわ）
    areaRecoverSec: 0.35,  // 面積を保つ速さ
    edgeRecoverSec: 10.0,
    smoothSec: 10.0,
    stretchMax: 2.5,
    puff: 1.0,
    bulge: 0.22,           // 握ったとき、まわりにふくらむ量
    pressRadius: 2.3,      // 握る範囲（半径の倍数）
    gripReach: 1.0,        // ふちを握ったとき中へ押す強さ（0 だと外へ広がるだけ）
    pressSpeed: 1.1,       // 握る強さ。大きい=深くへこむ
    pressRampSec: 0.22,    // ぎゅっと最大になるまでの時間（秒）
    dimpleSec: 4.5,        // 指のあとが消えるまで（秒）
    dimpleSize: 0.45,
    homeSec: 4.0,
    velKeep: 0.25,         // 勢いを残す割合（小さい=ぷるぷるせず、すーっと戻る）
    maxSpeed: 10,
    squashFull: 0.30,      // どのくらいへこんだら「最大へこみ」とするか（音・影の目安）
    airVolume: 0.22,       // 膨らむときの空気の音の大きさ

    colorLight: '#ffeee6',
    colorMid:   '#f6b9b2',
    colorDeep:  '#d68f9c',

    sound: {
      pitchHigh: 900,      // 軽く握ったときの空気の音の高さ(Hz)
      pitchLow: 260,       // 強く握ったときの低さ(Hz)
      lenShort: 0.1, lenLong: 0.3,
      gainLow: 0.3, gainHigh: 0.85, noise: 0.2,
      prefix: 'memory_'
    },
    vibeSqueeze: 18
  },

  /* ---------- ポップイット ---------- */
  popit: {
    cellSize: 0.16,       // 粒の間かく（画面の短い辺に対する割合）
    maxCols: 6,
    maxRows: 8,
    popSec: 0.07,         // 押してから裏返るまでの時間（秒）。大きい=ぐっと押さないと裏返らない
    flipDepth: 0.55,      // 裏返る直前の深さ（粒ごとに0.5〜この値でばらつく）
    springK: 900,         // 裏返る速さ。大きい=パチンと速い
    springDamp: 16,       // 裏返ったあとの揺れ。小さい=ぷるぷる続く
    pitchSpread: 0.18,    // 列ごとの音の高さのちがい（0 で全部同じ高さ）
    allDoneDelaySec: 0.5, // 全部押してから盤が裏返るまでの待ち（秒）
    flipSec: 1.0,         // 盤が裏返る時間（秒）
    sideColors: ['#7d6fb8', '#5f9db0'],   // 盤の色（表・裏）
    sound: {
      pitchHigh: 520,     // 軽く押したときの高さ(Hz)
      pitchLow: 210,      // 強く押したときの低さ(Hz)
      lenShort: 0.07, lenLong: 0.14,
      gainLow: 0.4, gainHigh: 0.9, noise: 0.15,
      prefix: 'popit_'
    },
    vibePoko: 12
  }
};
