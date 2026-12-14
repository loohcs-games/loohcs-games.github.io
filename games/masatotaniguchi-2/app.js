(() => {
'use strict';

/* 登場人物とシナリオ */
// スピカの台本　[返事, 彼女の言葉, 態度, 心の声]
// j = 冗談、c = 寄り添う、f = 好意を伝える、x = 無神経
const records=[
 {title:"橙色のバイパス",style:"シティポップ",hint:"跳ねるベースと電気ピアノ",id:"tangerine",color:"#ff916f"},
 {title:"雨の窓辺",style:"ソロピアノ",hint:"ゆっくり、鍵盤の余韻を聴く",id:"window",color:"#79e0e5"},
 {title:"月のワルツ",style:"ジャズ",hint:"鉄琴の音で踊る三拍子",id:"luna",color:"#c2a4ff"}
];
const cast=[
 {
  id:"kohaku",name:"橘 琥珀",nick:"琥珀",en:"Kohaku",age:25,job:"ジャケットデザイナー",tag:"いつも、笑うほうが先。",
  quote:"私の顔、描いてみる？　美化してね。",
  moods:["悲しくなる前に、思いきり笑いたいな。","今日はちょっと、聞き役を休みたい。","今夜ぐらい、遠回しなことはナシね。"],
  intos:["おっ、その手があった！","そういうとこ、気付くんだ。","ちょっと待って。今のは効いた。"],
  cue:["なんかさ、帰るとき、足が勝手に弾んじゃうやつがいい。低い音がボン、って。","たまには鍵盤の音だけでいいな。ぽつん、ぽつんって、今の窓みたいな。","踊れないけど、ワン、ツー、スリーってやるの、今ならちょっとやりたい。"],
  pick:"店長に最後の一枚、任されちゃった。どれにする？",
  yes:["あ、これだ！　見て、左足だけ先に駅に向かってる。","……この音が消えるまで、ちょっと、一緒に黙ってて。","私のカウントで踊れる？　いち、に、さん……あ。足、踏んだ。"],
  no:"あれ、そう来た？　じゃあ、そっちの好きなところを教えて。",
  offbeat:{
   open:[
    ["お客さま、そこは何かチケットっぽいの、出してくれないと。","お代はいいです。……まじめに言われると、なんか照れる。","それ、レシートだよ。……で、座る？"],
    ["あ、運んでくれるんだ。半分こ、ちょっと面白いと思ったんだけどな。","待った。まずは椅子だけ、ね。","……割るのはそっちか。ほんとに誘ってたんだけど。"]],
   object:["そんなにちゃんと見る？　今のうち、目玉焼きで笑っといてよ。",null,"で、君はさ。この絵、好き？　そこ、聞きたい。"],
   memory:["青。……あ、今の、真面目に答えちゃった。","待って、まだ下描きもできてないから。",null],
   middle:[
    ["もう一枚、か。失敗したこの丸も、結構かわいいけどな。","名前の前に、まず曲名ね。……ペン貸して。","……うん。君が何を書こうとしてたのか、知りたかったな。"],
    ["ほんとだ。……ねえ、口の話、避けたでしょ。","あっ、そっちの話？　……ちょっと、お水飲むね。","ふふ。で、私の似顔絵は？　まだ感想聞けてないよ。"]],
   last:["そういうの、今はちょっと泣いちゃうから。困るって。","卒業、か。次が何かは、もうちょっと考えさせて。","……研究会かあ。私、けっこう勇気出して聞いたんだけど。"]
  },
  first:[
    ["そこ、今日だけ指定席なんですけど。チケットはお持ちですか？",[
    ["このレシート、最前列って書いてない？","お客様！　それ、昨日のコンビニのです！","j","ふふ、ちゃんと乗ってくれた。"],
    ["誰か来るなら、隣で待つよ","ううん、空けといた。……言わせないでよ。","c","来てくれる気がしてたんだ。"],
    ["君の隣なら、いくらでも出す","高いよ？　最後の電車、一本ぶんとか。","f","冗談で流すの、惜しいな。"]]],
    ["今夜でこの店もおしまい。ねえ、私の指定席、最後に半分こする？",[
    ["まず椅子を真っ二つにします","あはは、弁償代も半分こね！","j","私が言おうとしたのに。"],
    ["こっちの椅子、持ってくるね","うん。そこ、レコードの音が一番きれいだよ。","c","近くても、平気だ。"],
    ["半分じゃ足りない。もう少しそばがいい","……うん。椅子、こっち寄せて。","f","近い。いや、私から言ったんだけど。"]]]
  ],
  anchor:"私が初めてここに来たの、納品から逃げて。そっちは？　スピカに来た最初の理由。",
  facts:[
    ["雨宿り。傘が折れてさ","そこに、傘の骨で作ったランプあるでしょ。あれ、店長の趣味。","雨宿り","嵐の日、傘が壊れた話をする","覚えてる。ずぶぬれの人に店長がタオルを貸してた。あれ、君か！"],
    ["ここのプリンが目当てで","わかる。スプーンが立つほどかたい。そこがいい。","プリン","プリンの写真を一枚送る","やっぱりプリンだ。私の初ジャケットより写真うまいの、悔しい。"],
    ["迷い猫のチラシを見て","あっ、あの縞々の。今は八百屋の看板猫だよ。","迷い猫","八百屋の猫に会いに誘う","よし、あいつには、お礼におやつ一袋だ。"] ],
  object:["わ、このジャケットまだあったんだ。私のデビュー作。笑うなよ？　夕焼けが、どう見ても目玉焼き。",[
    ["塩コショウ、少々で名盤になる","うまい。くそ、今の帯に書きたかった！","j","失敗談にしてよかったな。"],
    ["ここ、雲の縁だけ赤い。好きだな","……そこ、締め切りの朝に塗り直したの。","c","見てほしかったところだ。"],
    ["今の絵のほうが売れそうだね","ん。まあ仕事だから、売れたほうがいいけどね。","x","急に打ち合わせみたい。"]]],
  memories:[
    ["水色の観覧車","私さ、描いてみたいの。朝一番、まだ誰も乗ってない、水色の観覧車。","開園前に並ぼっか。あ、私、ごはん係ね。"],
    ["港の赤い灯台","港に、ちっちゃい赤い灯台があるの。いつかそこに座って絵を描きたいんだ。","海風すごいよ。紙が飛ばないように、両端持ってね。"],
    ["黄色い路面電車","走ってるところを描きたいんだよね。あの、商店街を抜ける黄色い路面電車。","そう、それ！　一本逃したら、次が来るまでコロッケ食べよ。"]],
  memoryChoices:[
    ["どんな色から描くの？","最初はね、必ず青。私、影から描くんだ。","c","仕事の話、もっとしてもいいんだ。"],
    ["隅に小さく、僕も描いてよ","小さくでいいの？　じゃあ私も横に描く。","f","並べて描いたら、どんなかな。"],
    ["写真で済むのに、手間かけるね","……うん。手間が好きでやってるからね。","x","そこ、伝わらないかあ。"]],
  mid:[
    ["あちゃ。最後のリクエストカード、水滴でぐしゃぐしゃ。どうしよ、これ。",[
     ["この丸を、お月さまにしよう","じゃあ、その下に屋根と……この店、描こうか。","j","一緒に描くの、久しぶりだ。"],
     ["二人の名前、書けるところ残ってる？","うん、小さめに寄り添えば、ね。","f","近くに書いとこ。"],
     ["予備をもらって、書き直せば？","そうだね。最後ぐらい、きれいにしないとね。","c","乾くまでとっとけばいいかな。"]]],
    ["見て、店長が一人ずつの似顔絵描いたんだって。私、口が顔の半分ある。",[
     ["いいな。僕なんて、ほぼ眉毛","ほんとだ！　並べたらちょうど一人前！","j","こんなに笑ったの、いつぶり？"],
     ["笑ったときの口元、僕も好きだよ","……待って、今ちょっと口の閉じ方忘れた。","f","いいって言ってくれるんだ。"],
     ["ちゃんとヘッドホンも描いてあるね","ね。毎日見ててくれたんだなって、ちょっと、くるね。","c","ここに来てよかった。"]]]
  ],
  recallMe:"じゃあ今度、二人でその日の続きしようよ。君がこの店に来るきっかけになった、あの日の。",
  contradiction:"あれ？　さっきと話、違わない？　……ま、絵も下描きは何度でも変えるけど。",
  recallHer:"明日もし、私がスケッチブック持って駅にいたら。どこ行きの切符、買ってくれる？",
  missed:"そこもきれいだけど……さっき、行きたいとこ言ったの、聞こえなかった？",
  last:["ねえ。スピカがなくなったら、私たちって、なんていう知り合いになるんだろ。",[
    ["目玉焼き研究会。会員二名","学会の会場、うちの台所でもいいですか。","j","次も、あるんだ。"],
    ["知り合い、そろそろ卒業したい","……言うねえ。今の、もう一回言って。","f","あ、これ、私だけじゃないんだ。"],
    ["この店のことを、二人で覚えてる人","それ、すごくいいね。たまに答え合わせしようよ。","c","なくならないものもあるんだ。"]]],
  hidden:[
    ["最初のクレジット","端にある、小さな星は？","……妹のサイン。ボツになった絵に、こっそり金の星を描いてくれたの。だから一枚目は、二人の名前で出したんだ。","最初に私の絵を好きだって言ってくれた人。","一枚目の絵にある星は、妹のサイン。"],
    ["片耳の理由","そのヘッドホン、いつも片耳だけ外すよね","スピカのドアが鳴るたび、誰が入ってきたか気になってさ。……最近は、ほぼ一人に絞れてる。","はい、今のでバレました。","片耳を空けていたのは、ドアの音を待っていたから。"],
    ["白いジャケット","さっきから、その白い封筒、大事そうだね","これね、まだ音の入ってない、架空のレコード。いつか誰かとの一日を、ジャケットに描きたくて。","今さ、描きたい絵が浮かんだよ。","いつか二人の一日を、一枚の絵にしたい。"]],
  parting:"電車、間に合うね。……私ね、明日が来てほしくなかったんだけど。今は、ちょっと迷ってる。",
  closes:["好きだよ。次はデートしよう","明日、一緒に絵を描きに行かない？","出口で立ち止まって、琥珀の言葉を待つ","またどこかで。元気でね","白いジャケット、二人の明日で埋めよう"],
  endings:[
    ["イヤホンの片方","じゃあ、もう始めよ。ほら、右と左、どっちがいい？","終電の座席で初めて肩が触れた。曲が終わっても、琥珀はイヤホンを抜かなかった。"],
    ["午前九時のモデル","いいよ。モデルは君。寝坊したら、眉毛二倍で描くからね。","翌朝八時半。待ち合わせの改札に、もう鉛筆を走らせている彼女がいた。"],
    ["絵の裏のラブレター","ちょっと、待って。……私、君のことが好き。はい、これは持って帰って！","渡された似顔絵の裏に、小さな字で「やっと言えた」と書いてあった。"],
    ["またねの練習","連絡先ぐらい交換しとこ。今度、プリンのおいしい店、教えて。","友達が一人増えた夜。最初のメッセージは、少し焦げたプリンの写真だった。"],
    ["乾かない絵の具","んー。今日のこと、きれいなまま覚えてたいな。だから、ここまで。","ガラスの向こうで琥珀が小さく手を振った。今度会う場所は、決まっていない。"],
    ["半分の指定席","今日はもう帰るね。……ごめん、うまく笑えそうにないや。","隣の椅子だけが、最後まであたたかかった。"],
    ["ふたりの一枚目","そう言ってくれるの、待ってた。……君がいるところが、私の次の店。","春、琥珀のアトリエで。新しいジャケットの夕陽の下には、小さな影が二つ並んでいた。二つの名前の間に、金色の星が一つ。"]]
 },
 {
  id:"rei",name:"黒瀬 怜",nick:"怜",en:"Rei",age:27,job:"深夜ラジオのパーソナリティ",tag:"沈黙が、いちばん正直。",
  quote:"私の声だけで、私のこと決めないでね。",
  moods:["今夜は台本なし。私を笑わせて。","少し黙ってても、気にしないでね。","聞き逃したくないから、はっきり言って。"],
  intos:["……ずるい、今の。","うん。そういうの、いいね。","放送なら、ここで曲に逃げるのに。"],
  cue:["足元に響く低音、好き。こう、街じゅうの信号が青になるようなやつ。","誰も歌ってない、静かなピアノが聴きたい。雨にかぶるくらいの。","二人で回れる曲がいい。三つ数えて、また一から始まるような。"],
  pick:"さて、今夜のラストナンバー。選曲は、隣にいるあなたに。",
  yes:["……うん、ちょうどいい。私の足がリズム取ってるの、見ないで。","これ。さっき私が聴きたかった音。……音量、このままで。","三拍子。正解。ここ、踊るにはちょっと狭いね。"],
  no:"ふうん、そっちか。私のリクエスト、ちょっと分かりづらかった？",
  offbeat:{
   open:[
    ["常連さん。もうちょっと、砕けた感じでどうぞ。","……そう。ひとまず、隣の席の人から始めてもいい？","はい、砂糖。……聞きたいのは、そういうことじゃなかったんだけど。"],
    ["……そういうことを言われると、時計、見ちゃうね。","気を遣わせたね。……しばらくレコード、聴こうか。","じゃあ、四回目は私の目を見て、ほんとのこと言って。"]],
   object:["優等生の答えだね。大喜利のつもりだったのに。",null,"銀河より、もう少し近いところ。……私、まじめに聞いてるよ。"],
   memory:["発声の取材？　……しまった、また仕事の声になった。","そこ、まだ一人でしか行ったことないの。",null],
   middle:[
    ["そのまま、か。もうちょっと変なお便りを選べばよかった。","……そっか。お返事、曲が終わるまで待って。","マイク、そっちに置くね。逃げずに答えてほしかったから。"],
    ["うん。……でも、氷に負けるのは少し悔しいね。","この距離でも聞こえるよ。もう少し、小さな声で話すね。","氷の次、今度こそあなたの番。……聞かせて。"]],
   last:["危ない。そんなことしたら、今度は七秒じゃ済まない。","そこまで決めちゃう？　……まだ、最後の言葉も決めてないのに。","冗談にするには、ちょっと早かったかな。"]
  },
  first:[
    ["ラジオの人だ、って顔。……今夜だけ、ただの隣の席の人でいい？",[
     ["じゃ、隣の人。砂糖取ってくれる？","はい、二つ。……飲むの、ソーダなのに？","j","あ、笑っちゃった。"],
     ["うん。僕も今日は、ただの常連で","了解。じゃあ、閉店まで少しだけ。","c","声、作らなくていいんだ。"],
     ["ほんとは前から、隣に座りたかった","そう。……そのわりには、三か月もかかったね。","f","一度、私から座ろうとしたのは内緒。"]]],
    ["ねえ。最後の夜なのに、さっきからずっと時計を見てる。待ち合わせ？",[
     ["秒針とにらめっこ。三連敗中","無理でしょ。あの子、まばたきしないから。","j","そういうくだらない話、助かる。"],
     ["この店の時間、もう少し延ばせないかなって","一緒だ。……今、まったく同じこと考えてた。","c","うれしい偶然。"],
     ["声をかけるタイミング、逃してた","……今がちょうどよかった、ってことにしてあげる。","f","今夜は、待った甲斐があった。"]]]
  ],
  anchor:"この店の音を、一つだけ録って帰れるとしたら。あなたなら、何を選ぶ？",
  facts:[
    ["ドアの鈴。誰か来るの、嬉しいから","三つ、音が重なるの。……よく聴いてるとね。","ドアの鈴","入口の上の、小さな鈴を指さす","来る人の音、ね。私が入ってきたときも、嬉しかった？"],
    ["コーヒー豆を挽く音","分かる。あの三十秒だけ、誰も無理に話さない。","ミルの音","カウンターの奥のミルを指さす","うん。一杯分、店長にお願いしようか。"],
    ["レコードの最後の、ぷつっ、て音","……趣味がいいね。終わったあとにしか聴こえない音。","針の音","盤のいちばん内側で、針が跳ねるのを待つ","あ、今。……やっぱり、ちょっと寂しい音だね。"]],
  object:["先週、生放送で七秒も黙っちゃったの。放送事故。……あの時間、何してたと思う？",[
    ["銀河の端から、お便りが届くのを待ってた","正解。ちょうど土星あたりで渋滞してたの。","j","いいな、この人の時間の使い方。"],
    ["言葉を、ちゃんと選んでたんじゃない？","……うん。そのまま言うと泣きそうで。","c","笑い話にしなくて済んだ。"],
    ["プロでも、そんなミスするんだ","するよ。人間なので。","x","一番分かってる。自分が。"]]],
  memories:[
    ["朝の防波堤","最近なぜか、朝の防波堤に立つ夢を見るの。左から波、右から船のエンジン。","うん。きっと、左から波が来る。"],
    ["夜明けの歩道橋","誰も渡ってない、夜明けの歩道橋っていいよ。最初の一台が、足の裏に響くから。","そう。最初の車、二人で当ててみようか。"],
    ["始発前のホーム","始発前のホーム、好きなの。最初のアナウンスが入る前、鳥の声だけ響くの。","一番電車より早い鳥たち、紹介するね。"]],
  memoryChoices:[
    ["そこでは、どんな声で話すの？","たぶん、今ぐらい。隣の人にだけ聞こえる声。","c","この距離、悪くない。"],
    ["そのとき、隣にいてもいい？","……朝、すごく早いけど。起こしてくれるなら。","f","まずい。想像しちゃった。"],
    ["その時間に起きるなんて、絶対無理だな","ふふ、無理して付き合わなくていいよ。","x","そういうつもりで話したんじゃないけど。"]],
  mid:[
    ["お便りです。『好きな人が近すぎて、話せません』。……あなたなら、なんて返す？",[
     ["マイクをお返しします、黒瀬さん","まさかの生返し。……一回、ＣＭに逃げていい？","j","少しぐらい、気づいてよ。"],
     ["近くにいるなら、そのままでいいよ","そう？　ずっと、そのままになっちゃうかもよ。","c","それは、少し困るんだけど。"],
     ["僕も今、同じことで困ってます","……別の方から、同じお便りが届きました。","f","よかった。一人じゃなかった。"]]],
    ["さっきから氷が鳴るたびに、話し始めるのがかぶるね。どうぞ、お先に。",[
     ["氷さんが先に手を挙げてました","では氷さん、一言。……あ、いま溶けましたね。","j","こんな番組、やりたいな。"],
     ["話さなくても、居心地いいなって","うん。七秒以上の沈黙、ここなら平気だ。","c","帰りたくないな。"],
     ["怜の声、もう少し近くで聴きたい","……ここまでなら。これ以上は、耳が赤いの見えるから。","f","声、裏返らなかったよね。"]]]
  ],
  recallMe:"レコーダー、十分くらい空きがある。さっきあなたが持って帰りたいって言った音、録りに行こうか。",
  contradiction:"あれ。さっきとは別の音だね。……私、人の言葉を覚えるのは得意なの。",
  recallHer:"今度は私の番。朝の音を一緒に録るとしたら、どこへ連れてってくれる？",
  missed:"そっか。……さっきの場所、いっしょに想像してると思ってた。",
  last:["実はね、今度の金曜で私の番組もおしまい。最後の一言、まだ決められなくて。",[
    ["『続きは夢で』。寝不足の人も救える","ふふ。それ、お昼の番組なら大事故だね。","j","最後くらい、笑ってもいいか。"],
    ["一人だけに届くと思って、言ってみたら？","……一人なら、もう、決まってる。","c","こちらを見てる、あなたに。"],
    ["そのあと僕が『おかえり』って言いたい","じゃあ、スタジオの外で。その言葉、予約していい？","f","泣くかもしれない。"]]],
  hidden:[
    ["七秒の空白","そのとき、誰のこと考えてた？","母の古い葉書が出てきたの。昔、私が一人でラジオごっこしてた頃の。文面はね、『今日もよく聞こえます』。","その七秒だけ、子供に戻ってた。","母からの最初の便りは「今日もよく聞こえます」。"],
    ["消せないテイク","そのレコーダー、何が入ってる？","一度だけここの音を録ったの。あなたがくしゃみして、私が笑って。……何回録り直しても、それよりいい音が録れない。","消せなくなった理由、聞かないで。","何度録り直しても、くしゃみと笑い声が残った。"],
    ["次の番組","放送が終わったら、何を録りたい？","海。二人でマイクを一本ずつ持って、離れて歩くの。最後に同じところで会う。……そういう、二人でしか録れない音。","隣の人に、もう一本を渡したい。","二つのマイクで、また出会うまでの海の音を録りたい。"]],
  parting:"まもなく終電です。お忘れ物は……ああ、だめだ。あなたの前でも、仕事の声になる。",
  closes:["仕事じゃない怜が好きだ。付き合ってほしい","駅まで、傘に入れてくれる？","何も言わず、七秒待つ","金曜の放送、ちゃんと聴くよ","海へ行こう。僕がもう一本のマイクを持つ"],
  endings:[
    ["放送終了後の二人","もう一度、素の声で言うね。……私も、好き。こっち、入る？","駅までの道を、怜は一番遠回りできる方角へ歩いた。傘に当たる雨音まで、いつもより近い。"],
    ["傘一本の距離","どうぞ。……もうちょっとこっち。肩、ぬれちゃうでしょ。","改札で別れた後、短い音声が届いた。「次は晴れてても、会おうね」"],
    ["七秒後の告白","……五、六、七。……好きです。ああ、言えた。今の、録っておきたかった。","その夜初めて、声の仕事をしている彼女が、両手で顔を隠した。"],
    ["ラジオネームは常連","じゃあ、最後にお便りちょうだい。あなたのなら、名前がなくても分かるから。","金曜の夜、彼女は三通目の葉書を、いつもよりゆっくり読んだ。"],
    ["入りそびれた声","うん、ありがとう。でも……今の私たち、少しだけ周波数が違うみたい。","改札の向こうから、いつもの声で「おやすみなさい」と聞こえた。"],
    ["ここで一度、ＣＭです","……ごめん。やっぱり、今は一人で聴くね。","彼女は静かにヘッドホンをつけた。コーヒーの冷める音まで聞こえそうだった。"],
    ["左右の波音","じゃあ、左の音をお願い。私は右。……ちゃんと、私のところまで帰ってきてね。","夜が明ける海で、二つの足音が重なった。新しい番組の最初の七秒は、波の音と、こらえきれなかった二人の笑い声だ。"]]
 }
];
const endings=["告白","約束","逆告白","友達","すれ違い","ひとり","特別編"];
const clues=[
 "好感度75以上で、選曲と彼女の記憶を当てて告白する。",
 "好感度60以上。最初の自分の話を覚えて、ふたりで過ごす提案をする。",
 "好感度70以上。Ｂ面を聴き、選曲を当て、ふたりの記憶を守って言葉を待つ。",
 "自分からさよならを言う。好感度50以上なら、友達として次がある。",
 "少し気持ちがずれた夜にも、最後まで話してみる。",
 "警戒が70に届くと、ここで会話は終わる。",
 "３つのＢ面を集める。今夜もＢ面を聴き、選曲と記憶をすべて当て、好感度85以上で特別な一言を選ぶ。"
];

/* 進行と分岐 */
const times=['23:24','23:27','23:31','23:35','23:39','23:43','23:47','23:50','23:54','23:57'];
const deepAt=[2,5,8];
const clamp=n=>Math.max(0,Math.min(n,100));
const styles=['j','c','f'];
function shuffle(size,random=Math.random){
 const pile=Array.from({length:size},(_,i)=>i);
 for(let n=size-1;n>0;n--){
  const j=Math.floor(random()*(n+1));[pile[n],pile[j]]=[pile[j],pile[n]];
 }
 return pile;
}
function newNight(who,hard=false,rand=Math.random){
 const draw=n=>Math.floor(rand()*n);
 return {who, hard, mood:draw(3), opening:draw(2), middle:draw(2),place:draw(3),want:draw(3),
  order:times.map(()=>shuffle(3,rand)), step:0, heart:hard?12:20,guard:hard?18:12,log:[],response:null,
  fave:null,detail:null, deep:null, song:null, songOk:null,herOk:null,meOk:null,style:'',streak:0, end:null,notes:[]};
}
function newBook(){return {ends:[{},{}], secrets:[[],[]], games:0, run:null, sound:false, instant:false, hard:false}}
function scene(s,book){
 const a=cast[s.who], m=a.memories[s.place],i=s.step;
 let sq, options;
 switch(i){
 case 0:sq=a.first[s.opening];break;
 case 1:sq=[a.anchor,a.facts.map((v,k)=>[v[0],v[1],'self',k])];break;
 case 2:sq=a.object;break;
 case 3:sq=[m[1],a.memoryChoices];break;
 case 4:sq=[a.cue[s.want]+' '+a.pick,records.map((r,k)=>[r.title,k===s.want?a.yes[k]:a.no,'music',k])];break;
 case 5:sq=a.mid[s.middle];break;
 case 6:sq=[a.recallMe,a.facts.map((v,k)=>[v[3],k===s.fave?v[4]:a.contradiction,'me',k])];break;
 case 7:sq=[a.recallHer,a.memories.map((v,k)=>[v[0],k===s.place?v[2]:a.missed,'her',k])];break;
 case 8:sq=a.last;break;
 case 9:{
  const all=book.secrets[s.who].length===3;
  const invites=a.closes.slice(0,all?5:4);
  return {line:a.parting,options:invites.map((v,k)=>[v,'','close',k]),final:true};
 }}
 options=i===4?sq[1]:s.order[i].map(j=>sq[1][j]);
 const slot=deepAt.indexOf(i);
 if(slot>=0&&s.deep===null){
  const v=a.hidden[slot];
  options.push([v[1],v[2],'deep',slot]);
 }
 return {line:sq[0],options,slot};
}
function finishId(s,k){
 let h=s.heart;
 const hard=s.hard?5:0, meets=min=>h>=Math.min(100,min+hard);
 if(s.guard>=70)return 5;
 if(k===4&&s.deep!==null&&s.songOk&&s.meOk&&s.herOk&&meets(85))return 6;
 if(k===0&&meets(75)&&s.herOk&&s.songOk)return 0;
 if(k===1&&meets(60)&&s.meOk)return 1;
 if(k===2&&meets(70)&&s.deep!==null&&s.meOk&&s.herOk&&s.songOk)return 2;
 if(k===3&&meets(50))return 3;
 return 4;
}
function advise(s){
 if(s.end===4){
  const n=s.last;
  if(n===3)return '友達として次に会うには、好感度をもう少し上げてから別れよう。';
  if(n===1&&!s.meOk)return '最初に自分が話したことと、後半の答えをそろえてみよう。';
  if((n===4||n===2)&&s.deep===null)return '３・６・９回目のどこかで、Ｂ面の質問をしてみよう。';
  if(!s.songOk&&n!==1)return '選曲のヒントは、彼女が口にする音やリズム。曲を選ぶ前にもう一度読もう。';
  if(!s.herOk&&n!==1)return '彼女が話した風景を覚えておこう。';
  if(!s.meOk&&(n===4||n===2))return '自分が最初に話したことを、次は最後まで覚えておこう。';
  return clues[[0,1,2,3,6][n]].replace(/(\d+)以上/g,(_,x)=>(Number(x)+(s.hard?5:0))+'以上');
 }
 if(s.end===5)return '警戒が70に達した。今夜の気分と、返し方の繰り返しに気をつけよう。';
 if(s.end===6)return 'ふたりのＢ面が一枚になった。回想から、この夜の続きを読み返せます。';
 return ['次は最後の一言を、相手に譲ってみても。','今度は、もう一歩踏み込んだ告白を。','３つのＢ面をそろえると、最後の誘い方が増えます。','次は別れ際に、ふたりで過ごす提案をしてみよう。'][s.end];
}
function act(book,idx){
 const s=book.run;
 if(!s||s.response||s.end!==null)return;
 const a=cast[s.who],q=scene(s,book), item=q.options[idx];
 if(!item)return;
 const [reply,answer,type,k]=item, hard=s.hard;
 const remember=(key,v)=>s.notes.push([key,v]);
 let h=0,g=0,face=0,thought='',caption='',line=answer;
 const last=type==='close';
 if(last){s.last=k;s.end=finishId(s,k)}
 else if(type==='deep'){
  s.deep=k;const got=book.secrets[s.who],v=a.hidden[k];
  if(!got.includes(k)){got.push(k);caption='Ｂ面を発見　「'+v[0]+'」'}else{caption='Ｂ面　「'+v[0]+'」'}
  h=10;g=-7;face=3;thought=v[3];remember('Ｂ面',v[4]);
 }else if(type==='self'){
  s.fave=k;h=6;g=-2;caption='自分の話';thought=s.who?'言葉にすると、覚えていられる気がする。':'その日のこと、もうちょっと聞きたい。';
  remember('あなた',a.facts[k][2]);
 }else if(['music','me','her'].includes(type)){
  const song=type==='music',me=type==='me';
  const hit=k===(song?s.want:me?s.fave:s.place);
  if(song){s.song=k;s.songOk=hit;remember('かけた曲',records[k].title)}
  else if(me)s.meOk=hit;else s.herOk=hit;
  if(hit){
   h=song?14:11;g=-8;face=song?1:3;
   caption=song?'リクエスト成功':me?'話がつながった':'覚えていた';
   thought=song?'私の聴きたいもの、ちゃんと届いてた。':me?'あの話、まだ続いてたんだ。':'そんな小さなことまで。';
  }else{
   h=song?-3:-6;g=song?15:21;face=2;
   caption=song?'別の曲がよかったみたい':me?'話が食い違った':'記憶違い';
   thought=me?'私の聞き間違いかな。':'期待しちゃったな、少し。';
  }
 }else{
  const fits=type===styles[s.mood],misread=type===styles[(s.mood+1)%3];
  s.streak=type===s.style?s.streak+1:1;s.style=type;
  if(type==='x'){h=-8;g=26;face=2;thought=k;caption='少し距離ができた'}
  else if(s.streak>=3){
   const overdone=s.who?
    {j:'笑ったら、次は本音を聞ける？',c:'私が何を言っても、合わせてくれそうだね。',f:'今夜のあなた、ずっと直球ね。少し、息をつかせて。'}:
    {j:'またボケる？　……たまには私がボケたいな。',c:'ねえ、私にばっかり気を遣ってない？',f:'さっきからずっと、それ。……ちょっと休憩！'};
   line=s.streak===3?overdone[type]:s.who?'……少し、曲に集中するね。':'うん。……曲、聴こっか。';
   h=-3;g=17;face=2;caption='返しがワンパターン';thought='ほかの顔も、見たかったな。';
  }else if(misread&&!fits){
   h=2;g=8;caption='少し空回り';face=0;
   const alt=a.offbeat;
   const exchange={0:alt.open[s.opening],2:alt.object,3:alt.memory,5:alt.middle[s.middle],8:alt.last};
   line=exchange[s.step]?.[s.mood]||answer;
   const aside=[
     ['乗ってくれたら、もう少し話せそう。','一緒に笑いたいだけなんだけど。','今日は、軽い話にしておきたいな。','もう一度、ふざけてみようか。','笑ってさよならしたい。'],
     ['ゆっくり仲良くなりたい。','','今はもう少し、ここで話そうよ。','まだ、うまく返せない。','もう少し、考える時間がほしい。'],
     ['ほんとはどう思ってるの？','少しくらい、本気にしてよ。','','笑ってごまかさなくてもいいのに。','最後くらい、まっすぐ聞かせて。']
   ];
   thought=aside[s.mood][[0,2,3,5,8].indexOf(s.step)]||k;
  }else{
   h=fits?13:8;g=fits?-7:-2;face=type==='j'?1:type==='f'?3:0;thought=k;
   caption=fits?'今夜の気分にぴったり':'気持ちが近づいた';
  }
 }
 if(s.step===3)remember(a.nick,a.memories[s.place][0]);
 if(hard&&!last){if(h>0)h=Math.max(1,h-1);if(g>0)g+=4}
 const prevH=s.heart,prevG=s.guard;
 s.heart=clamp(s.heart+h);s.guard=clamp(s.guard+g);
 if(s.guard>=70)s.end=5;
 if(s.end!==null){
  const shelf=book.ends[s.who],prev=shelf[s.end];s.isNew=!prev;
  shelf[s.end]={count:(prev?.count||0)+1,hard:s.hard||!!prev?.hard,score:Math.max(s.heart,prev?.score||0)};
  book.games++;
 }
 s.log.push({q:q.line,reply,line:last?a.endings[s.end][1]:line,time:times[s.step],deep:type==='deep'});
 if(!last&&s.end===null)s.response={reply,line,thought,caption,face,h:s.heart-prevH,g:s.guard-prevG,deep:type==='deep'};
}
function next(book){
 const s=book.run;
 if(!s||!s.response||s.end!==null)return;
 s.response=null;s.step++;
}

/* アイコンとロゴ */
const paths={
disc:'<circle cx="12" cy="12" r="9.7"/><circle cx="12" cy="12" r="3.1"/><path d="M5.2 12a6.8 6.8 0 0 1 6.8-6.8m6.8 6.8a6.8 6.8 0 0 1-6.8 6.8"/>',
play:'<path fill="currentColor" stroke="none" d="M6 4.7a1.5 1.5 0 0 1 2.3-1.2L20 10.8a1.4 1.4 0 0 1 0 2.4L8.3 20.5A1.5 1.5 0 0 1 6 19.3z"/>',
pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
settings:'<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/>',
heart:'<path fill="currentColor" stroke="none" d="M12 21C9 18.8 1.5 13.6 1.5 7.8A5.7 5.7 0 0 1 12 4.9a5.7 5.7 0 0 1 10.5 2.9C22.5 13.6 15 18.8 12 21z"/>',
pulse:'<path d="M2 12h4l3-8 5 16 3-8h5"/>',
sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q3 4 0 8m3-11q5 7 0 14"/>',
mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
note:'<path d="M9 17V5l12-2v12M9 9l12-2"/><ellipse cx="5.7" cy="17.5" rx="3.3" ry="2.6"/><ellipse cx="17.7" cy="15.5" rx="3.3" ry="2.6"/>',
time:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
close:'<path d="M5 5l14 14m0-14L5 19"/>',
log:'<path d="M6 2h13q1 0 1 1v18q0 1-1 1H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM8 2v20m4-15h5m-5 5h4"/>',
home:'<path d="m2 11 10-8 10 8m-17-2v12h5v-7h4v7h5V9"/>',
retry:'<path d="M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6"/>',
lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
check:'<path d="M4 13l5 5L20 6"/>',
star:'<path fill="currentColor" stroke="none" d="M12 0c1 9 3 11 12 12-9 1-11 3-12 12C11 15 9 13 0 12 9 11 11 9 12 0Z"/>',
help:'<circle cx="12" cy="12" r="9.4"/><path d="M9 9a3 3 0 1 1 4.8 2.4c-1.3.9-1.8 1.2-1.8 2.6m0 3v.25"/>',
train:'<rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14M8 18l-3 3m11-3 3 3M8 14.5h1m6 0h1M5 6h14"/>',
photo:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m3 18 5-5 4 4 4-5 5 5"/>'
};
const icon=(n,c='')=>`<svg aria-hidden="true" viewBox="0 0 24 24" class="ico ${c}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${paths[n]}</svg>`;
const brand=`<div class="brand"><span>${icon('disc')}${icon('star')}</span><div><small>RECORD CAFÉ</small>SPICA</div></div>`;
const shimmer=`<svg class="underline" viewBox="0 0 320 76" fill="none" aria-hidden="true"><path d="M2 56Q110 11 292 22Q322 24 296 28Q212 30 88 64Q56 74 87 62Q190 26 256 29" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M4 59Q75 26 225 19" stroke="currentColor" stroke-width="1.4"/><path d="M277 8Q278 24 289 25Q278 26 277 42Q276 26 265 25Q276 24 277 8Z" fill="#fff6d9"/></svg>`;

/* 画面と操作 */
const I = icon;
const catalogue = '<a class="catalogue" href="../../">← ゲーム一覧にもどる</a>';

const key='loohcs:spica-night-1',root=document.getElementById('game'),dialog=document.getElementById('sheet');
const toast=document.getElementById('notices');
let page='cover',albumTab=0,book=newBook(),volatile=false,msgTimer,pickTrack=null,preview=null,activeSong=-1,slow=false;
const music=new Audio();music.loop=true;music.preload='none';music.volume=.4;
const plus=n=>n>0?'+'+n:String(n);
const count=(id)=>Object.keys(book.ends[id]).length;
const total=()=>count(0)+count(1);
const showMessage=t=>{clearTimeout(msgTimer);toast.textContent=t;toast.classList.add('up');msgTimer=setTimeout(()=>toast.classList.remove('up'),2750)};
try{const stored=JSON.parse(localStorage.getItem(key));if(stored&&stored.ends?.length===2&&stored.secrets?.length===2)book=Object.assign(newBook(),stored)}catch{volatile=true}
function save(){
 try{localStorage.setItem(key,JSON.stringify(book))}
 catch{if(!volatile)showMessage('このブラウザでは今回だけの記録になります');volatile=true}
}
function loadMusic(i){
 if(!book.sound||document.hidden){music.pause();return}
 if(activeSong!==i){music.src='./'+records[i].id+'.mp3';activeSong=i}
 if(music.paused)music.play().catch(e=>{
  if(e.name==='AbortError'||!book.sound)return;
  book.sound=false;save();soundIcons();showMessage('再生するときは音量ボタンを押してください')
 });
}
function currentSong(){return preview??((page==='night'||page==='ending')?book.run?.song:null)??1}
function soundIcons(){
 document.querySelectorAll('[data-a="sound"]').forEach(el=>{
  el.innerHTML=I(book.sound?'sound':'mute')+(el.classList.contains('setting')?'音楽　'+(book.sound?'オン':'オフ'):'');
  el.setAttribute('aria-label',book.sound?'音楽をオフにする':'音楽をオンにする');el.setAttribute('aria-pressed',String(book.sound))
 });
 document.querySelectorAll('.samp').forEach(el=>{
  let playing=book.sound&&preview===Number(el.dataset.v);
  el.setAttribute('aria-pressed',String(playing));
  el.innerHTML=I(playing?'pause':'play')+'<span>'+(playing?'停止':'試聴')+'</span>';
 });
}

document.addEventListener('visibilitychange',()=>{if(document.hidden)music.pause();else if(book.sound)loadMusic(currentSong())});
const btn=(action,content,cls='',v='',attrs='')=>`<button class="${cls}" data-a="${action}" data-v="${v}" ${attrs}>${content}</button>`;
const round=(a,i,label,extra='')=>btn(a,I(i),'round '+extra,'',`aria-label="${label}" title="${label}"`);
const sound=()=>round('sound',book.sound?'sound':'mute',book.sound?'音楽をオフにする':'音楽をオンにする');
const close=()=>round('dismiss','close','閉じる');
const stageArt=(id,expression=0,cls='',event=false)=>`<div aria-hidden="true" class="art ${cls} ${event?'cg':cast[id].id} p${expression}"><div></div></div>`;
const top=(left=brand,extra='')=>`<header>${left}<nav>${extra}${sound()}${round('settings','settings','設定')}</nav></header>`;
const albumIcon=()=>btn('album',I('disc')+'回想<small>'+total()+'/14</small>','plain');
function cover(){
 const resume=book.run&&book.run.end===null;
 return `<div class="main-art" role="img" aria-label="深夜のレコード喫茶で、琥珀と怜がこちらを見ている"></div><div class="veil"></div>
 <div class="flecks" aria-hidden="true">${Array.from({length:20},(_,i)=>`<i style="left:${(i*31.6+4)%97}%;top:${(i*67+7)%98}%;animation-delay:-${i*.71}s"></i>`).join('')}</div>
 ${top()}
 <div class="cover-body">
  <div class="wordmark">
   <div class="rubric"><i></i>ONE LAST TRACK<i></i></div>
   <h1><span>終電まで<span class="ten">、</span></span><span>あと<span class="accent">一曲</span><span class="maru">。</span></span></h1>
   ${shimmer}${I('star','star-a')}${I('star','star-b')}
  </div>
  <div class="start-controls">
  ${btn(resume?'resume':'select',I('play')+(resume?'つづきから':'はじめる')+(resume?`<small>${cast[book.run.who].nick}  ${times[book.run.step]}</small>`:''),'primary start')}
  ${resume?btn('select','はじめから','sub-start'):''}
  <div class="pair">${albumIcon()}${btn('guide',I('book')+'遊び方','plain')}</div>
  ${catalogue}
  </div>
 </div>
 <div class="record-print">${I('star')}<span>SPICA RECORDS</span><i></i> 33⅓ RPM</div>`;
}
function select(){
 return `${top(btn('home',I('home')+'タイトル','small-btn'))}<section class="pick">
 <div class="intro"><div class="tiny">${I('star')} 23:24　下北沢・レコード喫茶スピカ</div>
 <h2>今夜、誰のとなりに座る？</h2><p>この店の営業は、今夜が最後。<br class="mob">終電まで、あと33分。</p></div>
 <div class="girls">${cast.map((a,j)=>btn('begin',`${stageArt(j,0)}<span class="girl-shade"></span><span class="girl-en">${a.en}</span><span class="profile"><span class="smallcap">${a.job}<span class="age">${a.age}歳</span></span><b>${a.name}</b><em>「${a.quote}」</em></span><span class="disc-tip">${I('disc')} ${count(j)}/7</span>`,'candidate',j,`aria-label="${a.name}の隣に座る　${a.job} ${a.age}歳"`)).join('')}</div>
 <div class="difficulties"><div class="tabs">${[0,1].map((v)=>btn('difficulty',v?'ハード':'ノーマル',book.hard===!!v?'on':'',v,`aria-pressed="${book.hard===!!v}"`)).join('')}</div><p>${book.hard?'心の声・気分・メモは非表示。必要な好感度が5上がります。':'心の声と会話メモを見ながら遊べます。'}</p></div></section>`
}
const delta=(n)=>n?`<small class="diff">${plus(n)}</small>`:'';
const meter=(i,label,n,change)=>`<div class="meter ${i}">${I(i)}<span>${label}</span><div class="bar"><i style="width:${n}%"></i></div><b>${n}</b>${delta(change)}</div>`;
const topGame=(s)=>`<header class="in-game"><div class="stat-pane">${meter('heart','好感度',s.heart,s.response?.h)}${meter('pulse','警戒',s.guard,s.response?.g)}</div><nav>${!s.hard?round('log','log','会話メモ'):''}${sound()}${round('pause','menu','メニュー')}</nav></header>`;
const equalizer=`<span class="eq"><i></i><i></i><i></i><i></i><i></i></span>`;
const tag=(txt)=>`<div class="tag">${txt}</div>`;
function trackOptions(){
 return `<div class="tracks">${records.map((r,i)=>`<div class="track ${pickTrack===i?'on':''}" style="--vinyl:${r.color}">
 ${btn('track',`<span class="vinyl"></span><span>${r.title}<small>${r.hint}</small></span>`,'track-choice',i,`aria-pressed="${pickTrack===i}"`)}
 ${btn('sample',I('play')+'<span>試聴</span>','samp',i,`aria-label="${r.title}を試聴・停止"`)}
 </div>`).join('')}
 ${btn('set-track',I('disc')+'この曲をかける','primary ok','',pickTrack===null?'disabled':'')}</div>`;
}
function night(s){
 const a=cast[s.who],q=scene(s,book),r=s.response;
 let photo=r?.face??(s.guard>=48?2:s.heart>=78?3:0),last=s.step===9,choosing=s.step===4&&!r;
 let opts='';
 if(r){
  opts=`<div class="reply-meta">${I(r.deep?'disc':r.g>0?'pulse':'star')}${r.caption}</div>
  ${!s.hard?`<div class="thought"><span>心の声</span>${r.thought}</div>`:''}
  ${btn('next',s.step===8?'最後の一言へ':'次へ','primary next')}`;
 }else if(choosing)opts=trackOptions();
 else opts=`<div class="answers">${q.options.map(([text,,type,k],n)=>{
  const special=type==='deep',rare=type==='close'&&k===4,got=special&&book.secrets[s.who].includes(k);
  return btn('answer',`<span class="choice-icon">${special?I('disc'):rare?I('star'):'<i></i>'}</span><span>${special?`<b>Ｂ面${got?'・既読':''}</b>`:rare?'<b>特別</b>':''}${text}</span>`, 'answer '+(special?'special':rare?'true':'')+(last?' closing':''),n)
 }).join('')}</div>`;
 return `<section class="game-layout ${choosing?'music-choice':''} ${r?'reply':''} ${last?'closing-time':''}">
 <div class="portrait">${stageArt(s.who,photo,'hero')}
  <div class="portrait-mask"></div>
  <div class="quote-float">${s.hard?I('disc')+' '+a.en+'　HARD':I('star')+a.moods[s.mood]}</div>
  ${s.song!==null?`<div class="now-playing">${book.sound?equalizer:I('disc')}${records[s.song].title}</div>`:''}
 </div>
 ${topGame(s)}
 <div class="play-panel">
 <div class="progress"><div>${I('time')}<b>${times[s.step]}</b><span>${s.step===4?'選曲':last?'最後の一言':s.step>4?'SIDE B':'SIDE A'}</span></div>
 <div class="dots" aria-label="全10回のうち${s.step+1}回目">${times.map((_,i)=>`<i class="${i<s.step?'done':i===s.step?'at':''}"></i>`).join('')}</div></div>
 <div class="scene">
 ${r?`<p class="your-line">${r.reply}</p>`:''}
 <div class="name-row"><b>${a.name}</b><i></i>${r?.deep?tag('Ｂ面'):''}</div>
 <p class="talk" aria-live="polite">${r?r.line:q.line}</p>
 </div>
 <div class="options">${opts}</div>
 </div></section>`;
}
function ending(id,who,review=false){
 const a=cast[who],s=book.run,e=a.endings[id],win=id<=2||id===6;
 const cg=id===0||id===6,photo=cg?(id===6?2+who:who):[3,1,3,0,2,2,3][id];
 const image=stageArt(who,photo,'hero',cg);
 return `<section class="game-layout ending">
 <div class="portrait">${image}<div class="portrait-mask"></div></div>
 <header class="end-top">${btn(review?'album-back':'home',I(review?'disc':'home')+(review?'回想':'タイトル'),'small-btn')}<nav>${sound()}${cg?round('view-art','photo','一枚絵を見る'):''}</nav></header>
 <div class="play-panel end-panel">
 <div class="end-title">${I('disc')} ${a.nick}　/　${endings[id]} ${(!review&&s.isNew)?tag('初回収'):''}</div><h2 class="${win?'won':''}">${e[0]}</h2>
 <p class="line-final">「${e[1]}」</p><p class="after">${e[2]}</p>
 ${!review?`<div class="report"><span>${I('heart')}好感度 <b>${s.heart}</b></span><span>${I('disc')}結末 <b>${count(who)}/7</b></span><span>Ｂ面 <b>${book.secrets[who].length}/3</b></span></div>
 <p class="hint">${I('star')}${advise(s)}</p>
 <div class="again">${btn('again',I('retry')+'もう一度','primary',who)}${btn('album',I('disc')+'回想','plain')}</div><div class="links">${btn('select','相手を選び直す','link')+(!s.hard?btn('log','会話を振り返る','link'):'')}</div>`:
 `<div class="again">${btn('album-back',I('disc')+'回想に戻る','primary')}</div>`}
 </div></section>`
}
function render(){
 root.className=page;
 root.innerHTML=page==='cover'?cover():page==='select'?select():page==='night'?night(book.run):page==='review'?ending(book.review,albumTab,true):ending(book.run.end,book.run.who);
 root.scrollTop=0;document.body.classList.toggle('instant',book.instant);
 soundIcons();
 if(page==='night'&&book.run.response)root.querySelector('.scene').classList.add('speaking');
}
function go(to){
 page=to;preview=null;pickTrack=null;render();loadMusic(currentSong());
}
let fromPage='cover',detailBack=false;
function modal(title,inner,cls=''){
 dialog.className=cls;
 dialog.innerHTML=`<div class="sheet-head"><h2 id="sheet-title">${title}</h2>${close()}</div><div class="sheet-body">${inner}</div>`;
 if(!dialog.open)dialog.showModal();
 dialog.querySelector('.sheet-body').scrollTop=0;
}
function dismiss(){
 dialog.close();detailBack=false;
}
function guide(){
 modal('遊び方',`<div class="help-head">最終営業日のレコード喫茶スピカ。<br>顔なじみの彼女と、終電までの33分。</div>
 <div class="guides">
 <section>${I('heart')}<div><b>今夜の気分を読む</b><p>返事で好感度と警戒が変わります。今夜の気分はプレイごとに決まります。同じ調子が続くと空回り。警戒が70に達すると会話は終了です。</p></div></section>
 <section>${I('disc')}<div><b>一晩に一度、Ｂ面を聴く</b><p>3・6・9回目に特別な質問が出ます。聞けるのは一晩に一つ。3つ集めた相手には、特別な最後の一言が追加されます。</p></div></section>
 <section>${I('note')}<div><b>最後にかける曲を選ぶ</b><p>会話を手がかりに、彼女が今聴きたい一枚を選んでください。「試聴」を押すと音楽が流れます。</p></div></section>
 <section>${I('log')}<div><b>自分の言葉も覚えておく</b><p>ノーマルは右上のノートで話を確認できます。ハードはメモと心の声、気分のヒントが消え、判定も厳しくなります。</p></div></section>
 <section>${I('star')}<div><b>ふたりの結末は、各7種類</b><p>「回想」から、集めた結末とＢ面を何度でも。未回収の項目を押すとヒントが出ます。</p></div></section>
 </div><p class="fine">${volatile?'現在は画面を開いている間だけの記録です。':'進行と回想は、このブラウザに自動で保存します。'}</p>${btn('dismiss','閉じる','primary ok')}`)
}
function pause(){
 modal('メニュー',`<div class="listmenu">${btn('dismiss',I('play')+'会話に戻る','primary')+btn('guide',I('book')+'遊び方','plain')+btn('settings',I('settings')+'設定','plain')+btn('home',I('home')+'タイトルに戻る','plain')}</div>${catalogue}<p class="fine">${volatile?'この画面を閉じると記録は残りません。':'進行を保存しました。タイトルで「つづきから」を選べます。'}</p>`)
}
function settings(){
 modal('設定',`<div class="listmenu">${btn('sound',I(book.sound?'sound':'mute')+'音楽　'+(book.sound?'オン':'オフ'),'plain setting')+btn('speed',I('star')+'画面の演出　'+(book.instant?'オフ':'オン'),'plain setting','',`aria-pressed="${!book.instant}"`)}</div>
 <p class="fine">初期設定では音楽はオフです。試聴するとオンに切り替わります。</p>
 <div class="credit">SPICA RECORDS<br>終電まで、あと一曲。<br><small>Original Soundtrack　/　全3曲</small></div>`)
}
function log(){
 const s=book.run,a=cast[s.who];
 modal('会話メモ',`<div class="memos">${s.notes.map(([k,v])=>`<p><b>${k}</b>${v}</p>`).join('')||'話した内容はここに残ります。'}</div>
 <h3>今夜の会話</h3>${s.log.slice().reverse().map(x=>`<div class="history"><span>${x.time}　${a.nick}</span><p>${x.q}</p><p class="you">${x.reply}</p><p>${x.line}</p></div>`).join('')||'<p>まだ会話を始めていません。</p>'}`)
}

function album(){
 detailBack=false;
 const id=albumTab,a=cast[id],got=book.ends[id];
 modal('回想　<small>'+total()+' / 14</small>',`<div class="tabs">${cast.map((x,j)=>btn('tab',x.name,j===id?'on':'',j,`aria-pressed="${j===id}"`)).join('')}</div>
 <div class="album-title">結末 <span>${count(id)} / 7</span></div>
 <div class="shelf">${a.endings.map(([t],i)=>btn('entry',`${got[i]?I('disc'):I('lock')}<span>${got[i]?t:'？？？'}</span><small>${got[i]?((got[i].hard?'HARD  ':'')+endings[i]):'ヒント'}</small>`,got[i]?'obtained':'locked',i)).join('')}</div>
 <div class="album-title">Ｂ面 <span>${book.secrets[id].length} / 3</span></div>
 <div class="shelf">${a.hidden.map(([t],i)=>{
 const unlocked=book.secrets[id].includes(i);return btn('secret',I(unlocked?'star':'lock')+'<span>'+(unlocked?t:'？？？')+'</span><small>'+(!unlocked?'ヒント':'読み返す')+'</small>',unlocked?'obtained':'locked',i)
 }).join('')}</div><div class="fine">回収した物語は、ここで読み返せます。</div>`,'album');
}
function detail(title,txt,footer=''){
 detailBack=true;modal(title,`<div class="detail"><p>${txt}</p>${footer?`<p class="fine">${footer}</p>`:''}</div>${btn('detail-back','一覧に戻る','plain ok')}`);
}
function start(id){
 book.run=newNight(id,book.hard);save();go('night');
}
function choose(i){
 const n=book.run;
 if(!n||n.response||n.end!==null)return;
 preview=null;pickTrack=null;
 act(book,i);save();if(n.end!==null)albumTab=n.who;
 go(n.end!==null?'ending':'night');
}
function albumDismiss(){if(detailBack)album();else dismiss()}
dialog.addEventListener('cancel',e=>{e.preventDefault();albumDismiss()});
dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)albumDismiss()});
let gate=0;
document.addEventListener('click',e=>{
 const el=e.target.closest('button[data-a]');if(!el||el.disabled)return;
 const a=el.dataset.a,v=Number(el.dataset.v),s=book.run;
 if(['answer','next','set-track'].includes(a)){
  if(performance.now()<gate)return;gate=performance.now()+185
 }
 if(book.sound&&a!=='sound'&&a!=='sample'&&music.paused)loadMusic(currentSong());
 switch(a){
 case 'home':dismiss();go('cover');break;
 case 'sound':book.sound=!book.sound;if(!book.sound)preview=null;save();loadMusic(currentSong());soundIcons();break;
 case 'speed':book.instant=!book.instant;save();render();settings();break;
 case 'guide':guide();break;
 case 'settings':settings();break;
 case 'dismiss':albumDismiss();break;
 case 'pause':pause();break;
 case 'log':log();break;
 case 'album':fromPage=page;album();break;
 case 'tab':albumTab=v;album();break;
 case 'entry':
 if(book.ends[albumTab][v]){dismiss();book.review=v;go('review')}
 else detail('結末のヒント',clues[v],v!==5?'好感度はノーマルの目安です。ハードでは5上がります。':'');
 break;
 case 'secret':{
 const girl=cast[albumTab],memo=girl.hidden[v];
 if(!book.secrets[albumTab].includes(v))detail('Ｂ面のヒント',times[deepAt[v]]+'、'+(deepAt[v]+1)+'回目の会話で、Ｂ面の質問を選んでみよう。','それまではＢ面を使わずに。');
 else detail(memo[0],`<span class="ask">${memo[1]}</span>${girl.nick}「${memo[2]}」`,memo[3]);break;
 }
 case 'detail-back':album();break;
 case 'album-back':go(fromPage);album();break;
 case 'select':dismiss();go('select');break;
 case 'difficulty':book.hard=!!v;save();render();break;
 case 'begin':
 if(s&&s.end===null)modal('新しい夜を始める？',`<p>今ある${cast[s.who].nick}との会話は、最初からになります。集めた結末とＢ面は残ります。</p><div class="listmenu">${btn('again','新しい夜を始める','primary',v)+btn('dismiss','戻る','plain')}</div>`);
 else start(v);break;
 case 'again':dismiss();if(page==='ending')book.hard=s.hard;start(v);break;
 case 'resume':book.hard=s.hard;save();go('night');break;
 case 'next':next(book);save();render();break;
 case 'answer':choose(v);break;
 case 'track':pickTrack=v;
 document.querySelectorAll('.track-choice').forEach((b,i)=>{b.setAttribute('aria-pressed',i===v?'true':'false');b.parentElement.classList.toggle('on',i===v)});
 document.querySelector('[data-a="set-track"]').disabled=false;break;
 case 'sample':{
  if(preview===v&&book.sound){preview=null;book.sound=false;music.pause()}else{preview=v;book.sound=true;music.currentTime=0;loadMusic(v)}
  save();soundIcons();break;
 }
 case 'set-track':if(pickTrack!==null)choose(pickTrack);break;
 case 'view-art':{
 const which=page==='review'?albumTab:s.who, id=page==='review'?book.review:s.end;
 modal('一枚絵',stageArt(which,(id===6?2:0)+which,'full-art',true),'photo-view');break
 }
 }
});
document.addEventListener('keydown',e=>{
 if(dialog.open||e.target.closest('button')||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.key==='Escape'){if(page==='night')pause();else if(page==='review'){go(fromPage);album()}else go('cover');return}
 if(page!=='night')return;
 if(e.key==='Enter'||e.key===' '){e.preventDefault();root.querySelector('.next')?.click()}
 if(/^[1-5]$/.test(e.key))root.querySelectorAll('.answer,.track-choice')[+e.key-1]?.click()
});
render();
if(volatile)showMessage('このブラウザでは記録は今回だけ有効です');
function preload(){['rei','kohaku','finale'].forEach(n=>{const i=new Image();i.src='./'+n+'.webp'})}
if(document.readyState==='complete')preload();else window.addEventListener('load',preload,{once:true});

})();
