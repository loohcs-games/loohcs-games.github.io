// ゲームの一覧。
// 自分の名前の枠（// ---- 名前 ---- の下の1行）だけを直す。他の人の枠は触らない。
// 行の先頭の「// 」を消して、title と description を書く。
// id は games/ の中のフォルダ名と同じ。author は GitHub のユーザー名（本名は書かない）。
// date は最初に出した日時、updated はゲームを直して出し直した日時（どちらも日本時間）。トップは新しい順に並ぶ。
window.GAMES = [
  { id: "hakoniwa", title: "箱庭", author: "loohcskshirasaki", date: "2026-10-29 08:29", description: "歩く・掘る・置く。第2回で1プロンプトから出した箱庭" },
  { id: "bouka-roulette", title: "防火防災管理者ルーレット", author: "loohcskshirasaki", date: "2026-10-29 15:38", description: "じゃんけんではなく運命で決める。なるべく派手に。音あり" },
  { id: "toshocard-chusen", title: "図書カード抽選会", author: "loohcskshirasaki", date: "2026-11-05 13:34", description: "アンケートのお礼。2〜88 の番号から3人を抽選する。音あり" },
  { id: "ike", title: "池", author: "loohcskshirasaki", date: "2026-11-06 01:30", description: "錦鯉の池を真上から眺める。水面にふれると餌が落ち、なぞると逃げる。時刻で光が変わり、ときどき雨が通る" },
  { id: "haku", title: "拍", author: "loohcskshirasaki", date: "2026-11-06 01:52", description: "輪が丸に重なる瞬間に、丸を押す音ゲー。長い丸は押したまま玉を追う。約1分、難しさ3段階。クリック・タッチ・Z/X/W キー。音あり" },
  { id: "bou", title: "棒人間バトル", author: "loohcskshirasaki", date: "2026-11-06 01:52", description: "左右から来る棒人間を、殴る・蹴る。パンチは3発つながる。全5波、最後に親玉。音あり" },
  { id: "keybeat", title: "キーボードビート", author: "loohcskshirasaki", date: "2026-11-06 03:10", description: "落ちてくる音を、線の上で D F J K を押して鳴らす音ゲー。押した音がそのまま曲になる。約1分、難しさ3段階、最後に転調。音あり" },
  { id: "sensuikan", title: "潜水艦バトル", author: "loohcskshirasaki", date: "2026-11-06 03:10", description: "海の上の船から爆雷を落として、潜水艦を沈める。レーダーつき、全4海域、最後に巨大潜水艦。昔の「Super Depth」の海の面が手本。音あり" },
  { id: "tamatsuki", title: "夜のビリヤード", author: "loohcskshirasaki", date: "2026-11-12 15:54", description: "閉店まぎわの撞球場で、ナインボールを三番勝負。← → でねらい、↑ ↓ で強さ、Space で撞く。キーボードだけで遊べる。最後の相手は奥の間に。小さな音あり" },
  { id: "danmaku", title: "月夜の弾幕", author: "loohcskshirasaki", date: "2026-11-15 09:39", updated: "2026-11-21 06:07", description: "弾のすき間を、まん中の白い点だけでくぐる縦画面の弾幕シューティング。Z で撃つ、Shift でゆっくり、X で月光（ボム）。道中・中ボスのあと、月を食む大蛾と五つの術。難しさ3段階。キーボードだけで遊べる。音あり" },
  { id: "akikan", title: "空き缶撃ち", author: "loohcskshirasaki", date: "2026-11-15 09:35", updated: "2026-11-18 02:04", description: "夕方の空き地で、柵の上の空き缶を撃つ FPS。マウスでも、キーボードだけでもねらえる。空中の缶を撃つとまた浮く。全5面、最後に跳ねて近づく大缶。はじめに拳銃か機関銃をえらべる。音あり" },
  { id: "gyaku-invader", title: "逆インベーダー", author: "loohcskshirasaki", date: "2026-11-15 14:05", description: "こんどは自分が UFO。空から弾を落として、街のビルを1ブロックずつ削って更地にする。必殺レーザーで軒並み。更地にすると地面が割れて都市要塞が出てくる。キーボードだけで遊べる。音あり" },
  { id: "ookami", title: "狼のいる夜", author: "loohcskshirasaki", date: "2026-11-15 15:26", description: "20:00 から翌朝 6:00 までの 20 コマを、狼に見つからずに生き延びる選択肢ゲーム。謎解き（生存）、戦い（吸血鬼）、恋愛（白猫）、世界観への引き込み、読み物、の5つの軸で面白さを組む。最初はコミカルに、何度か死ぬうちに、思っていたより深い夜に入っていく。キーボードだけで遊べる。音あり" },
  { id: "chika10", title: "地下十階", author: "loohcskshirasaki", date: "2026-11-18 03:20", description: "町の外れの穴に潜る、不思議のダンジョン風のローグライク。地形は毎回ちがう。お宝を持ち帰って道具屋で売り、武器屋で強い武器と盾を買って、また潜る。十階の地底の王は、何度か往復しないと倒せない。進みは自動で記憶される。キーボードだけで遊べる。音あり" },
  { id: "wakusei", title: "惑星こわし", author: "loohcskshirasaki", date: "2026-11-18 03:17", description: "月から順に出てくる惑星を、魔法でひたすらこわす。Z で弾、X で魔法、ゲージがたまったら Space で必殺技。カットインが入って、こわすと粉々に飛び散る。最後はブラックホール。負けはない。キーボードだけで遊べる。音あり" },
  { id: "kaijohan", title: "解除班", author: "loohcskshirasaki", date: "2026-11-22 05:27", updated: "2026-12-03 05:30", description: "5対5のタクティカル FPS。訓練ロボットのチームで撃ち合う。味方4体と敵5体は bot。遊び方は2つ。爆破は、装備を買って装置の設置と解除を争う7ラウンド先取（港・駅・温室の3マップ）。デスマッチは、倒れてもすぐ復活する50点先取で、木箱の山とやぐらのある積木演習棟を走り回る。しゃがんだままジャンプすると高く跳べて、青い縁の箱に登れる。難しさ3段階。WASD とマウス、PC 向け。音あり" },
  { id: "douga-beat", title: "動画ビート", author: "loohcskshirasaki", date: "2026-11-23 01:16", description: "YouTube の動画に合わせて D F J K で叩く音ゲー。URL を貼って、叩いて録れば譜面になる。作った譜面はリンクで渡せる。動画の音が出る" },
  { id: "oujou", title: "王城おとし", author: "loohcskshirasaki", date: "2026-11-23 02:40", description: "剣と魔法の、5対5の攻城戦。英雄8人から1人をえらび、味方4人（bot）と三本の道を進む。兵士と一緒に塔を折り、森の魔物と竜を倒して強くなり、店で装備を買う。相手の王城を半分まで削ると、城そのものが守護巨人として立ち上がる。1試合10〜15分、難しさ3段階。キーボードだけで遊べる。PC 向け。音あり" },
  { id: "ookami-fight", title: "狼のいる夜 夜戦", author: "loohcskshirasaki", date: "2026-11-22 05:03", description: "「狼のいる夜」の少女と彼で闘う、2D の対戦格闘。弱・中・強をつないで、魔法陣の必殺技と奥義で決める。二段跳び、空中ダッシュ、盾。CPU と3段階、ふたり対戦、観戦。「技」ボタンひとつで必殺技が出る。キーボードだけで遊べる。音あり" },
  { id: "minesweeper", title: "花のマインスイーパー", author: "loohcskshirasaki", date: "2026-11-29 03:20", description: "地雷をぜんぶよけると、地雷が花に変わるマインスイーパー。最初の一手は必ず安全で、運まかせの場面が出ない盤だけが出る。初級・中級・上級、ヒントつき、昼と夜の色。キーボードだけで遊べる。マウスとタッチも可。音あり" },
  { id: "nagagutsu", title: "長靴ジャンプ", author: "loohcskshirasaki", date: "2026-11-30 22:11", description: "黄色い合羽の子が走る・跳ぶ・踏む、横スクロールのアクション。雨あがりの野原、きのこの森、たきのがけを抜けて、沼の主に会いにいく。面に隠れた虹のかけらを集めると、最後にかかる虹の色がふえる。全4面、何度でもやり直せる。キーボードだけで遊べる。音あり" },
  // ---- yuuuuuuuuuuhh ----
  { id: "yuuuuuuuuuuhh", title: "モチモチグランプリ", author: "yuuuuuuuuuuhh", date: "2026-10-29 14:40", description: "おもちのモチが食べものレーサーと走る3Dカートレース。1人・2人・オンライン対戦" },
  { id: "yuuuuuuuuuuhh-2", title: "てっぺん", author: "yuuuuuuuuuuhh", date: "2026-10-29 16:05", updated: "2026-11-13 16:52", description: "街の上空に積み上がったガラクタを、ひたすら上へ。落ちたら、落ちたところから" },
  { id: "yuuuuuuuuuuhh-3", title: "ころころゴルフ", author: "yuuuuuuuuuuhh", date: "2026-10-29 16:05", description: "引っぱって打つ2Dゴルフ。全9ホール" },
  { id: "yuuuuuuuuuuhh-4", title: "グリーンヒルズ ゴルフ 3D", author: "yuuuuuuuuuuhh", date: "2026-10-29 16:05", updated: "2026-11-12 14:53", description: "風とクラブを読んで打つ3Dゴルフ" },
  { id: "yuuuuuuuuuuhh-5", title: "ねこロケット", author: "yuuuuuuuuuuhh", date: "2026-12-03 14:43", updated: "2026-12-03 14:49", description: "押してる間だけ上がるロケットで、いん石とUFOをよけながらさかなを集める横スクロール。ボスUFOから逃げきるとゾーンが進む。ハイパースター、バリア、じしゃく。集めたさかなで6種類のねこを買える。ログインすると続きから遊べて、連続ログインボーナスあり。引き継ぎコードで別の端末へ移せる。タップ・クリック・スペースキー。スマホ・PC 両対応。音あり" },
  { id: "yuuuuuuuuuuhh-6", title: "ひだまり坂", author: "yuuuuuuuuuuhh", date: "2026-12-03 16:00", updated: "2026-12-08 14:19", description: "オレンジ屋根の坂の村を歩きまわる3Dオープンワールド。村の家のほとんどに入れたり（おうち・台所・カフェ・お店）、車を運転したり、グライダーで飛んだり。昼・夕方・夜がめぐり、ネコやヒツジもいる。バトルモードではCPUや友達と最大32人で、部屋コードでオンライン対戦（狭まる嵐・武器ひろい・空から降下・観戦・同じ部屋で連戦）。WASD＋マウス、スマホ対応。音あり" },
  { id: "yuuuuuuuuuuhh-7", title: "エコー・アリーナ", author: "yuuuuuuuuuuhh", date: "2026-12-15 14:25", updated: "2026-12-15 14:51", description: "5秒ごとに、自分の動きをくり返す分身（エコー）が生まれる。分身に敵を倒してもらいながら生きのびるアクション。青い丸が味方、赤いトゲトゲが敵。円を描けば分身がバリアに。マウスはカーソルの位置にそのまま動く・WASD・スマホはドラッグ。音あり" },

  // ---- ishiritsu0-web ----
  { id: "ishiritsu0-web", title: "ミサイル乱射シミュレーター", author: "ishiritsu0-web", date: "2026-10-29 15:01", description: "夜の街でミサイルを撃ち合う。戦闘機も飛ばせる2Dシミュレーション" },
  { id: "mochi-bowling", title: "モチモチボーリング", author: "ishiritsu0-web", date: "2026-11-14 02:51", description: "もちもちのボールを指ではじいて10フレーム。1人・2人で交代、カーブもできる3Dボーリング" },
  { id: "ishiritsu0-web-2", title: "もちもちアーチェリー", author: "ishiritsu0-web", date: "2026-11-12 15:15", description: "押しっぱなしで弓をひいて、はなして撃つ。風を読んで的の真ん中をねらう。全10本、100点満点。音あり" },
  { id: "ishiritsu0-web-3", title: "もしもの世界史", date: "2026-12-10 14:43", updated: "2026-12-10 16:31", description: "紀元前500年から2026年まで、ローマや中国など実在の国（または地図の好きな地域）を導いて、史実とちがう世界史をつくる歴史シミュレーション。地図をクリックして農業・研究・兵器の購入・侵攻・外交の指示を出し、「次のターン ▶」で進める。音なし" },
  // ---- masatotaniguchi ----
  { id: "masatotaniguchi", title: "乱世の領主", author: "MasatoTaniguchi", date: "2026-10-29 16:41", description: "応仁の乱から明応九年まで、山城の国衆として家臣を使い、名分を整えて領国を育てる戦国箱庭。スマホ向け" },
  { id: "masatotaniguchi-2", title: "終電まで、あと一曲。", author: "MasatoTaniguchi", date: "2026-12-14 19:06", description: "閉店するレコード喫茶で、終電まであと33分。会話と最後の一曲を選ぶ短編恋愛ゲーム。全14エンド、スマホ対応、試聴・セーブあり。" },
  { id: "masatotaniguchi-3", title: "Academy Inc.｜街から始める塾経営", author: "MasatoTaniguchi", date: "2026-12-14 20:22", description: "駅前に小さな塾を開き、講座開発や広告、競合校の買収で全国へ。直営8校を引き継ぐシナリオも選べます。スマホ対応・自動保存・音あり。" },
  { id: "masatotaniguchi-4", title: "三国志 疾風戦陣", author: "MasatoTaniguchi", date: "2026-12-15 18:49", description: "5人の武将からひとりを選んで三つの戦場へ。敵をまとめて投げ、馬に乗って突進し、武将ごとの奥義で敵将に挑もう。スマホ・PC対応。音あり。" },
  { id: "masatotaniguchi-5", title: "天空特急フォクス", author: "MasatoTaniguchi", date: "2026-12-15 18:49", description: "空中都市を駆け抜ける横スクロール射撃。3地区を好きな順で巡り、手に入れたボスの技で次の弱点を突こう。スマホ・PC対応。音あり。" },
  { id: "masatotaniguchi-6", title: "まてまてポコ！", author: "MasatoTaniguchi", date: "2026-12-15 18:49", description: "森に逃げた8匹を100秒以内に捕まえよう。探知機で居場所を探り、木の実で誘って背後からそっと網を振る。スマホ・PC対応。音あり。" },
  { id: "masatotaniguchi-7", title: "島守りの巨人", author: "MasatoTaniguchi", date: "2026-12-15 18:49", description: "海から大地を持ち上げ、木を運んで島を育てよう。村人たちが三つの記念塔を建てるとお祭りが始まる。スマホ・PC対応。音あり。" },
  { id: "masatotaniguchi-8", title: "宝竜と五色の石", author: "MasatoTaniguchi", date: "2026-12-15 18:49", description: "宝石を指で動かして連鎖を狙うパズル。リーダーを選び、仲間の技と属性を組み合わせて3体の竜を倒そう。スマホ・PC対応。音あり。" },
  { id: "masatotaniguchi-9", title: "ネオン拳闘祭", author: "MasatoTaniguchi", date: "2026-12-15 18:49", description: "雨の屋上で挑む二本先取の対戦格闘。相手のガードを読んで、足払い、投げ、気弾を使い分けよう。スマホ・PC対応。音あり。" },
  { id: "masatotaniguchi-10", title: "百鬼一閃", author: "MasatoTaniguchi", date: "2026-12-15 18:49", description: "百を超える紙の鬼を相手に連撃を決めよう。味方の本陣を守りながら南北の砦を奪い、東の大鬼将を討て。スマホ・PC対応。音あり。" },
  { id: "masatotaniguchi-11", title: "そらいろルル", author: "MasatoTaniguchi", date: "2026-12-15 18:49", description: "モモンガのルルが空を冒険。吸い込んだ敵を星にして吐くか、飲んで力を手に入れるかを選び、雲の番人に挑もう。スマホ・PC対応。音あり。" },
  { id: "masatotaniguchi-12", title: "まきこみビーチ", author: "MasatoTaniguchi", date: "2026-12-15 18:49", description: "貝殻から車や家まで、転がすほど大きくなるヤドカリの引っ越し玉。追走と上空の2視点で、120秒以内に直径10mをめざそう。スマホ・PC対応。音あり。" },
  { id: "masatotaniguchi-13", title: "夜行列車の密室", author: "MasatoTaniguchi", date: "2026-12-15 18:49", description: "夜行列車で起きた三つの事件を解く推理ゲーム。車内を調べて証拠を乗客に見せ、証言に隠された矛盾を突こう。スマホ・PC対応。音あり。" },
  
  // ---- komasauna ----
  { id: "komasauna", title: "コロコロめいきゅう", author: "komasauna", date: "2026-12-15 16:18", description: "暗い3D迷路からボールを転がして脱出。かげから逃げて、カギを集めよう。矢印/WASDで移動、Spaceでダッシュ。音あり" },
  { id: "komasauna-2", title: "ボールふえるブロック", author: "komasauna", date: "2026-12-15 18:39", description: "ブロックを壊してボールをどんどん増やすブロック崩し。金色のボールを落とさないで！スマホは指で左右にドラッグ、PCはマウスか ← →、Bでボム。音あり" },

  // ---- stevenfridley42-tech ----
  { id: "stevenfridley42-tech", title: "僕の夏休み ― 永遠オリーブ地獄編 ―", author: "stevenfridley42-tech", date: "2026-11-12 14:53", description: "小豆島のオリーブ農園で夏休みを過ごす一人称3D。バスで島をめぐり、観光スタンプを集める。PC版 Chrome / Edge 向け。音あり" },
  { id: "stevenfridley42-tech-2", title: "VEGGIE SLASH", author: "stevenfridley42-tech", date: "2026-11-12 15:14", description: "飛び出す野菜をスワイプで切りまくる60秒のアーケードゲーム。1回で何個も切るとコンボ倍率。金のトマトと虹のキャベツも出る。スマホ・PC 両対応。音あり" },
  { id: "stevenfridley42-tech-3", title: "ナスっとドーナツ！🍆🍩", author: "stevenfridley42-tech", date: "2026-11-12 15:15", description: "左右に動くドーナツの穴をねらって、ナスを飛ばすタイミングゲーム。入るとハートがポンと出る。3回続けて入るとパーフェクト。スマホ・PC 両対応。音あり" },
  { id: "stevenfridley42-tech-4", title: "SWISH!", author: "stevenfridley42-tech", date: "2026-11-12 15:25", description: "手前のボールを上にスワイプして、リングに入れる一人称3Dバスケ。3回ミスで終わり。3回続けて入るとコンボで得点2倍、10点からリングが動く。スマホ・PC 両対応。音あり" },
  { id: "stevenfridley42-tech-5", title: "パブ・ダーツ", author: "stevenfridley42-tech", date: "2026-11-12 19:42", description: "押して集中、はなして投げる本格ダーツ。501・クリケット・カウントアップ、CPU対戦（3段階）、TON 80 などのアワード演出つき。スマホ・PC 両対応。音あり" },
  { id: "stevenfridley42-tech-6", title: "CROWD DASH 3D", author: "stevenfridley42-tech", date: "2026-11-12 20:05", description: "青い仲間の群れを左右に動かして、+50 や ×2 のゲートで人数を増やし、赤い敵の群れとボスを倒す3Dランゲーム。ステージは無限に続く。スマホ・PC 両対応" },
  { id: "stevenfridley42-tech-7", title: "SKY TAXI", author: "stevenfridley42-tech", date: "2026-11-12 20:26", updated: "2026-11-13 20:04", description: "島々の空で空賊の戦闘機と戦う3Dドッグファイト。宙返り・Uターン・回避ロールで敵の後ろをとる。撃墜でコインを集めて新しい飛行機を買い、ノルマ達成で航空自衛隊の階級が上がる。スマホ・PC 両対応" },
  { id: "stevenfridley42-tech-8", title: "始祖の大地", author: "stevenfridley42-tech", date: "2026-11-12 21:15", description: "1000万年前のアフリカで、類人猿の一族を率いる。地図も目印もない土地を嗅いで・聞いて・確かめ、試行錯誤で神経（スキル）を芽生えさせ、世代を重ねてホモ・ハビリスへ進化する。セーブあり。PC のキーボード向け（スマホはタッチ操作）" },
  { id: "stevenfridley42-tech-9", title: "カラーポップ", author: "stevenfridley42-tech", date: "2026-11-13 01:39", description: "隣り合うブロックを入れ替えて、同じ色を3つ以上そろえて消す60秒のパズル。連鎖でコンボボーナス。ハイスコア保存・一時停止つき。スマホ・PC 両対応。音あり" },
  { id: "stevenfridley42-tech-10", title: "PROJECT ORBIT", author: "stevenfridley42-tech", date: "2026-11-13 13:07", description: "ロケットを組み立てて、地球周回・月・火星をめざす3D宇宙開発シミュレーション。軌道マップ、ドッキング、宇宙ステーション・基地、資金と研究で進めるキャリアモード、チュートリアルつき。セーブあり。PC のキーボード・マウス向け" },
  { id: "stevenfridley42-tech-11", title: "コンコの雪山", author: "stevenfridley42-tech", date: "2026-11-14 04:43", description: "キツネのコンコがジャンプで頭上の氷を割り、雪山の頂上をめざすファミコン風アクション。全30の山とエンドレス、ランクと金のベリーでやり込める。← → で移動、Z でジャンプ、X でハンマー。スマホ・PC 両対応。音あり" },
  { id: "stevenfridley42-tech-12", title: "STRATO LANCER", author: "stevenfridley42-tech", date: "2026-11-14 04:46", description: "南洋の島々の上を飛ぶ、ドット絵の縦スクロール・シューティング。宙返りで弾をかわし、編隊を全滅させてパワーアップ。勲章・撃墜率ボーナス・2周目・実績でやり込める。矢印で移動、Z でショット、X で宙返り。スマホ・PC 両対応。音あり" },
  { id: "stevenfridley42-tech-13", title: "アメフト（開発中）", author: "stevenfridley42-tech", date: "2026-11-14 04:56", description: "NFL全32チーム・実在選手で遊ぶアメリカンフットボール。チーム対戦、1人の選手を操作する個人モード、オリジナル選手で殿堂入りをめざすキャリアモード、オンライン対戦。PC のキーボード・マウス向け。音あり" },
  { id: "stevenfridley42-tech-14", title: "ラスベガス・ポーカー", author: "stevenfridley42-tech", date: "2026-11-14 21:08", description: "テキサスホールデムとファイブカードドローを、AIや友達と遊ぶノーリミット・ポーカー。部屋を作って6桁の番号を伝えれば、友達も自分のスマホやPCから参加できる（部屋は作った人のブラウザで動く）。ルールブックつき。スマホ・PC 両対応。音あり" },
  { id: "stevenfridley42-tech-15", title: "渋谷3D探索", author: "stevenfridley42-tech", date: "2026-11-15 01:29", description: "国交省の3D都市モデル「PLATEAU」で再現した渋谷駅周辺1.5km四方を、一人称で歩いて・飛んで自由に探索する。昼と夜の切り替え、ミニマップつき。WASD で移動、マウスで視点、F で飛行。PC のキーボード・マウス向け（初回の読み込み約40MB）" },
  { id: "stevenfridley42-tech-16", title: "遍照の道 〜空海伝〜", author: "stevenfridley42-tech", date: "2026-11-17 16:03", description: "空海になって、讃岐の少年時代から唐への留学、高野山の開創、入定までの生涯を生きるドット絵の歴史RPG。読経・瞑想・書・儀式などの修行、建物の中での暮らし、昼と夜、伽藍づくり。セーブあり。PC のキーボード・マウス向け。音あり" },
  { id: "stevenfridley42-tech-17", title: "荒野の早撃ち", author: "stevenfridley42-tech", date: "2026-11-20 01:48", description: "夕焼けの荒野で、鐘を合図に照準を合わせて撃つ西部劇の早撃ち決闘。跳んでかわす8人の賞金首と、物陰から顔を出す無法者を撃ち倒す迎撃モード。マウスでねらってクリック、スマホはタップ。音あり" },
  { id: "stevenfridley42-tech-18", title: "みつけて！ライブカメラ", author: "stevenfridley42-tech", date: "2026-11-20 02:07", description: "街の防犯カメラを見回し、ズームして、手がかりに合う人物を見つけてビームで撃退する。1レベル3人、駅前・港・海水浴場…と場所が変わる。まちがえると −10秒、ライフ3つ。マウス・キーボード・タッチで遊べる" },
  { id: "stevenfridley42-tech-19", title: "白球の夏", author: "stevenfridley42-tech", date: "2026-11-20 02:10", description: "ポジションを選び、仲間と3年間を過ごして甲子園優勝をめざすドット絵の高校野球育成ゲーム。練習・学校行事・恋愛のあと、試合は自分の出番だけを操作（ミートカーソル打撃・投球・走塁・守備）。セーブあり。スマホ・PC 両対応。音あり" },
  { id: "stevenfridley42-tech-20", title: "海賊船長 3D", author: "stevenfridley42-tech", date: "2026-11-20 18:29", description: "風を読んで帆船を操り、舷側砲で撃ち合う3D海賊ゲーム。国の任務や賞金首で稼いで新しい船を買い、船長同士の一騎打ちを制して提督の旗艦を倒そう。セーブあり。PC のキーボード・マウス向け。音あり" },
  { id: "stevenfridley42-tech-21", title: "電子イス取りフィーバー", author: "stevenfridley42-tech", date: "2026-12-03 14:32", description: "音楽が止まったら価電子を4つの椅子に座らせる化学の椅子取りゲーム。不対電子・電子対を見きわめ、不対電子どうしをつないで共有結合で分子をつくる。2人対戦モードあり。クリック・タップ・キーボードで遊べる。音あり" },
  { id: "stevenfridley42-tech-22", title: "千二百万分の一 ―戦国転生―", author: "stevenfridley42-tech", date: "2026-12-03 14:33", description: "戦国の日本に生きた千二百万人のうち、誰に生まれるかはルーレット次第。家族や好敵手、師匠と出会い、一年ごとに過ごし方を選んで一生を生きる人生シミュレーション。死ぬと次の生へ。クリック・タッチで遊べる。音なし" },
  { id: "stevenfridley42-tech-23", title: "綱への道", author: "stevenfridley42-tech", date: "2026-12-03 14:37", description: "新弟子から横綱をめざす3D相撲人生ゲーム。稽古とちゃんこで体を作り、年6場所の本場所では立ち合いから自分で操作して取る（WASDで押す、Jで突っ張り、Kでまわし、Lで投げ）。番付・怪我・引退あり。セーブあり。PC のキーボード向け。音あり" },
  { id: "stevenfridley42-tech-24", title: "連邦捜査官 1984", author: "stevenfridley42-tech", date: "2026-12-03 14:38", updated: "2026-12-03 15:04", description: "1984年の架空の街ハーロウで、自分で作ったFBI捜査官になるオープンワールド。車で走り、聞き込み、指紋照合、金庫破り、銃撃戦、逮捕して署へ連行。連続事件の長編のあとは、小型機で東ベルリンへ潜入するスパイ編。キーボードとトラックパッドだけで遊べる。PC 向け。音あり" },
  { id: "stevenfridley42-tech-25", title: "COURTSIDE ELITE", author: "stevenfridley42-tech", date: "2026-12-04 12:33", description: "オリジナルの8チームから選んで戦う3Dバスケットボール。5対5・3対3・1対1、CPUの攻守、ファウルとフリースロー、延長つき。ボタン長押しで離すタイミングを合わせてシュート。ひとりで練習するモードもある。結果は保存。スマホ・PC 両対応。音あり" },
  { id: "stevenfridley42-tech-26", title: "タコ、海に生きる", author: "stevenfridley42-tech", date: "2026-12-04 12:33", description: "生まれたばかりのタコになって広い海を生きる一人称3Dサバイバル。足で歩き、ジェットで泳ぎ、擬態と墨でサメから逃げ、狩りで成長する。目標・能力・図鑑・沈没船の宝・格闘、伝説の大ザメも。PC のキーボード・マウス向け。音あり" },
  { id: "stevenfridley42-tech-27", title: "サピエンティアー音楽家人生ー", author: "stevenfridley42-tech", date: "2026-12-04 22:28", description: "歳をとらない音楽家になって、中世の城下町・近代のウィーンとパリ・現代の東京を生きる2Dドット絵の人生シミュレーション。曲を作り、街で弾き、ライブとヒットでドームを目指す。PC のクリックとキーボード向け。音あり" },
  { id: "stevenfridley42-tech-28", title: "鐘が鳴るまで ～星見ヶ丘高校物語～", author: "stevenfridley42-tech", date: "2026-12-04 22:35", description: "90年代PC風の育成型恋愛シミュレーション。高校3年間を1週ずつ、勉強・部活・バイトで自分をみがき、8人のヒロインと出会ってデートを重ねる。好きなときに告白して恋人になれて、付き合ってからのイベントも多数。ヒロインを狙うライバル3人との勝負もある。ヒロインの気分で会話の正解が毎回変わる。金魚すくい・射的・クレーンゲーム・神経衰弱のミニゲームや、となり町のヤンキーとのタイマンもある。体育祭のリレー、テストのクイズ、夏祭り、修学旅行など行事も多数。セーブあり。PC のクリック向け。音あり" },
  { id: "stevenfridley42-tech-29", title: "偽物はひとり", author: "stevenfridley42-tech", date: "2026-12-12 02:57", description: "吹雪で閉ざされた雪山の研究所。目覚めた5人のうち1人は昨夜つくられた「複製」。手がかりを調べ、制限時間つきの投票で見つけ出せなければ仲間が死に、酸素が減っていくサスペンス・ノベルゲーム。エンディング7種。セーブあり。スマホ・PC 両対応。音あり" },
  { id: "stevenfridley42-tech-30", title: "縄文ムラ物語", author: "stevenfridley42-tech", date: "2026-12-13 03:33", description: "縄文人になって森と海のほとりの小さなムラを育てる2Dドット絵・斜め見下ろしの村づくり＋狩りゲーム。狩り・採集・洞窟探検・ヌシ退治で村を大きくし、稲が伝わる弥生時代へ、そしてクニへ。長老のチュートリアルつき。セーブあり。PC のキーボード・マウス向け。音あり" },
  { id: "stevenfridley42-tech-31", title: "理性と信仰 ―ラティオ・エト・フィデス―", author: "stevenfridley42-tech", date: "2026-12-14 22:00", updated: "2026-12-15 10:25", description: "1310年のヨーロッパで学者か聖職者になり、研究して論文を出し、名声を上げる歴史シミュレーション。町を歩き、依頼の手紙で夜の館に忍び込み、家を建てる。WASD・マウスで操作。" },
  { id: "stevenfridley42-tech-32", title: "空気のつぶ 部屋の温度シミュレーター", author: "stevenfridley42-tech", date: "2026-12-15 00:53", description: "部屋の空気を色つきの粒で見せる、暖房・冷房と対流のシミュレーター。人の体力とおなかを見ながら、エアコン・カーテン・窓・ごはんで倒れないようにお世話する。グレードアップや1日の時間の流れもある。マウスで操作。" },
  { id: "stevenfridley42-tech-33", title: "ELEMENT BREAKER エレメント・ブレイカー", author: "stevenfridley42-tech", date: "2026-12-15 20:53", description: "ボスを倒してその能力を奪う横スクロールアクション。4体のボスには相性があり、どこから攻略するかがカギ。スライディング・中ボス・ネジで強化するショップ・ランクあり。矢印キー＋Z/Xで操作（ゲームパッド対応）。音あり" },
  { id: "stevenfridley42-tech-34", title: "アムルの隊商", author: "stevenfridley42-tech", date: "2026-12-15 20:58", description: "前1780年のメソポタミアとシリアで、ロバの隊商を率いる商人になる昔のRPG風ゲーム。安い町で買って遠くの町で売り、結婚して一族を継ぎ、町に商館を持ち、王の依頼もこなす。矢印キーで歩く、Zで話す、Xでメニュー。音あり" },
  { id: "stevenfridley42-tech-35", title: "ナイルの村とピラミッド", author: "stevenfridley42-tech", date: "2026-12-15 20:58", description: "古代エジプトの農村の長になり、村を育てながらクフ王のギザ大ピラミッドを築く斜め見下ろしの都市開発ゲーム。ナイルの増水と季節、石切り・運搬・傾斜路、できごとと王の信頼、村人8人の物語。紙芝居ムービーとチュートリアルつき。セーブあり。PC のマウス向け。" },

  // ---- mineiyuki ----
  // { id: "mineiyuki", title: "ゲームの名前", author: "mineiyuki", description: "ひとこと説明" },

  // ---- Remembarance ----
  { id: "remembarance", title: "星おぼえ", author: "Remembarance", date: "2026-12-03 15:12", description: "光った順番をおぼえて星をつなぎ、星座を作る記憶ゲーム。12個つなぐと夜が明ける。まちがいは3回まで。クリック・タップ・キーボードで遊べる。音あり" },

];
