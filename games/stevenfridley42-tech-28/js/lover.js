'use strict';
// =====================================================================
//  告白（いつでも）・恋人になってから・放課後の自由行動
// =====================================================================

// 告白の言葉（style）と場所（place）にはヒロインごとの「正解」がある
const CONFESS_WORDS = [
  { id: 'straight', label: '「好きだ。俺と付き合ってほしい」' },
  { id: 'gentle', label: '「これからも、一番近くで君を見ていたい」' },
  { id: 'playful', label: '「…俺と付き合ったら、毎日たぶん楽しいよ。どう？」' },
];
const CONFESS_PLACES = [
  { id: 'rooftop', name: '放課後の屋上', bg: 'rooftop', opt: { time: 'evening' } },
  { id: 'street', name: '夕暮れの帰り道', bg: 'street', opt: { time: 'evening' } },
  { id: 'park', name: '中央公園のベンチ', bg: 'park', opt: {} },
  { id: 'library', name: '誰もいない図書室', bg: 'library', opt: {} },
  { id: 'shrine', name: '星見神社の境内', bg: 'shrine', opt: {} },
  { id: 'clocktower', name: '時計台の丘', bg: 'clocktower', opt: { time: 'evening' } },
];

// 恋人になってからの台詞（ヒロインごと）
const LOVER = {
  yuzuki: {
    style: 'gentle', place: 'street', call2: '{mei}',
    yes: ['…うそ。夢じゃ、ないよね？', 'うん…！ 私も、ずっと好きだったよ。小さいころから、ずっと'],
    no: 'ごめんね…。{call}のこと、大事だよ。でも、まだ「幼なじみ」のままでいたいの',
    callEv: 'ねえ…これからは、「{mei}」って呼んでもいい？ 「くん」をつけると、なんだか遠い気がして',
    morning: 'おはよう、{call}。…ふふ、今日から「彼女」として迎えに来たんだよ',
    hand: '…手、つないでもいい？ 小さいころみたいに。…でも、あのころよりずっとドキドキする',
    lunch: 'お弁当、ふたり分作ってきたの。…卵焼き、甘いほうが好きだったよね',
    umbrella: '傘、忘れちゃったの？ …入って。肩、濡れちゃうから、もっとこっち',
    home: 'うちのお母さんがね、「やっとなの？」って笑ってた。…みんな、知ってたみたい',
    fight: '…ねえ、最近ちゃんと私のこと見てる？ 隣にいるのが当たり前になってない？',
    makeup: '…ううん、私も言いすぎた。仲直りのしるしに…ぎゅって、して',
    kiss: '…目、閉じててね。…{call}。大好き',
    future: '大人になっても、隣の家じゃなくなっても…ずっと、隣にいてくれる？',
    anniv: '付き合って{n}だね。…毎日が記念日みたいで、数えるの忘れちゃいそう',
    xmas: 'メリークリスマス。…去年までは「来年も」って願うだけだったのに、今年はちゃんと隣にいる',
    matsuri: '浴衣、{call}のために選んだの。…手、離さないでね。はぐれちゃうから',
    bday: '恋人からのプレゼントって、こんなに嬉しいんだね。…一生大事にする',
    valentine: '今年のは、「本命」ってちゃんと書いてあるの。…読まなくていいから！',
    touch: '…えへへ。{call}の手、あったかい',
    touchNo: 'わっ…！ ご、ごめん、ちょっとびっくりしただけ…',
    jealous: '…他の子とデート、してたんだね。…私、彼女なのに。バカみたい',
    breakup: '…わかった。でも、私たち、また「幼なじみ」に戻れるのかな…',
    talks: [
      { q: 'ねえ{call}、付き合ってから何か変わった？', a: [['柚季がもっと可愛く見える', 4, 'blush'], ['あんまり変わらないかも', 0, 'normal'], ['面倒が増えた', -4, 'sad']] },
      { q: '今度の休み、秘密基地の木、見に行かない？', a: [['行こう。ふたりの場所だもんな', 4, 'happy'], ['まだあるかな', 1, 'smile'], ['子どもっぽくない？', -3, 'sad']] },
      { q: 'もし私が遠くの大学に行くって言ったら、どうする？', a: [['会いに行く。何度でも', 4, 'blush'], ['応援するよ', 2, 'smile'], ['…別れる、かな', -5, 'sad']] },
    ],
  },
  chinatsu: {
    style: 'straight', place: 'park', call2: '{mei}',
    yes: ['…え。ちょ、ちょっと待って。心臓、レースのあとよりバクバクしてる', 'よしっ！ 付き合おう！ …へへ、あたし、今日から{call}の彼女だ！'],
    no: 'ご、ごめん！ そういうの、まだよくわかんなくて…。今は陸上でいっぱいいっぱいなんだ',
    callEv: 'ねえ、名字で呼ぶの、なんか部活の先輩みたいじゃん？ …これからは「{mei}」ね！',
    morning: 'おっはよー、{call}！ 一緒に朝練行こ！ 彼氏なんだから、当然でしょ？',
    hand: '手、つなご！ …って、あたしから言うの恥ずかしいな…。ほら、早く！',
    lunch: 'お昼、屋上で食べよ！ 唐揚げ多めに入れてきたから、半分あげる！',
    umbrella: '雨？ 走って帰れば平気…って、{call}、傘持ってるじゃん。…入れて？',
    home: 'うちの弟たちが「ねーちゃんの彼氏だー！」って騒いでてさ…。今度、遊んであげてよ',
    fight: '{call}、最近練習も見に来ないし…。あたしばっかり好きみたいじゃん！',
    makeup: '…あたしも意地張ってた。よし、仲直りの印にグラウンド一周、競争ね！',
    kiss: '…ゴールテープ切るときより、ドキドキした。…もう一回は、ナシ！ たぶん！',
    future: 'あたし、体育の先生になりたいんだ。…{call}は、ずっと応援席にいてくれる？',
    anniv: '付き合って{n}！ …記念日とか柄じゃないけど、ちゃんと覚えてたよ',
    xmas: 'メリクリ！ …プレゼント、ランニングシューズじゃないからね？ ちゃんとかわいいの選んだから',
    matsuri: '浴衣で走れないからさ…。{call}が、ちゃんと手、引っぱってよね',
    bday: 'えっ、彼女の誕生日ってこんなにしてもらえるの！？ …やばい、泣きそう',
    valentine: '今年は義理じゃないからね！ …本命チョコ、生まれて初めて作った',
    touch: 'へへっ…。なんか、照れるね',
    touchNo: 'わわっ！ い、いきなりはびっくりするって！',
    jealous: '…あたし以外の子と遊んでたんでしょ。…あたし、走るのは速いけど、こういうの、追いかけ方わかんないよ',
    breakup: '…そっか。…うん、大丈夫。あたし、走ってくる。…ついてこないで',
    talks: [
      { q: '{call}、次の大会、応援に来てくれる？', a: [['一番前で応援する', 4, 'happy'], ['行けたら行く', 0, 'normal'], ['興味ないかな', -4, 'angry']] },
      { q: 'あたしって、女の子っぽくないかな…', a: [['俺には一番かわいい', 4, 'blush'], ['千夏らしくていい', 3, 'smile'], ['もう少しおしとやかに', -3, 'sad']] },
      { q: '今度の日曜、一緒に走りに行かない？', a: [['もちろん、どこまでも', 4, 'happy'], ['歩きならいいよ', 1, 'smile'], ['休みは寝たい', -2, 'sad']] },
    ],
  },
  mio: {
    style: 'gentle', place: 'library', call2: '{mei}くん',
    yes: ['……。…いま、私の人生で一番、言葉が出てこない', '…はい。よろしく、お願いします。…物語の主人公って、こんな気持ちなのね'],
    no: '…ごめんなさい。まだ、自分の気持ちに名前がつけられないの',
    callEv: '…{mei}くん。…名前で、呼んでみた。…小説みたいに、うまくはいかないものね',
    morning: '…おはよう。…待ってたわけじゃない。本を読んでいたら、ちょうど{call}が来ただけ',
    hand: '…手。…ページをめくるより、ずっと難しい',
    lunch: '…お弁当、作ってみた。レシピ本どおりに。…味の保証は、できない',
    umbrella: '…雨の日の相合い傘。古典的ね。…でも、悪くない',
    home: '…うちの父が、{call}の好きな作家を聞いてた。…試験だと思って',
    fight: '…最近、私といても、上の空。…退屈なら、そう言って',
    makeup: '…私も、言葉が足りなかった。…手紙を書いたの。あとで、読んで',
    kiss: '……。…本で読んだのと、全然ちがった',
    future: '…いつか、本を書きたい。…一番最初の読者は、{call}がいい',
    anniv: '…付き合って{n}。日記に、ちゃんと書いた',
    xmas: '…メリークリスマス。…あなたに出会ってから、冬が嫌いじゃなくなった',
    matsuri: '…人混み、苦手。…でも、{call}の袖をつかんでいれば、平気',
    bday: '…恋人からの贈り物。…しおりにして、一生使う',
    valentine: '…手作り。…「深い意味はある」って、去年言ったでしょう。…今年は、もっと深い',
    touch: '…ん。…もう少し、このままで',
    touchNo: '…っ！ …急に、触らないで。…心の準備が',
    jealous: '…他の子と出かけたの、知ってる。…私、物語の脇役だったのかしら',
    breakup: '…そう。…この章は、ここで終わりなのね',
    talks: [
      { q: '…私たちのこと、もし小説にするなら、タイトルは何にする？', a: [['「図書室の約束」', 4, 'blush'], ['「澪と俺」', 1, 'smile'], ['小説にはならないよ', -3, 'sad']] },
      { q: '…{call}は、私のどこが好き？', a: [['言葉を大事にするところ', 4, 'blush'], ['全部', 2, 'smile'], ['顔かな', -2, 'angry']] },
      { q: '…今度、同じ本を読んで、感想を言い合わない？', a: [['いいね。何を読もう', 4, 'happy'], ['漫画でもいい？', 1, 'normal'], ['読むの遅いから', -2, 'sad']] },
    ],
  },
  reika: {
    style: 'straight', place: 'clocktower', call2: '{mei}さん',
    yes: ['…わ、わたくしに、そのようなことを…。…よくってよ', 'お受けいたしますわ。…その代わり、わたくしを一番幸せにしなければ、許しませんわよ'],
    no: '…お気持ちは嬉しいですわ。でも、わたくし、まだあなたを認めたわけではありませんの',
    callEv: '…これからは「{mei}さん」とお呼びしますわ。…特別な方だけに許す呼び方ですのよ',
    morning: 'ごきげんよう、{call}。…車で送られるより、あなたと歩くほうが好きになってしまいましたわ',
    hand: '…手。…エスコートは殿方の役目ですわよ。…しっかり、握ってくださいまし',
    lunch: 'シェフに作らせたお弁当…ではなくて、わたくしの手作りですわ。…感想は？',
    umbrella: '相合い傘…庶民の風習ですのね。…わたくし、気に入りましたわ',
    home: 'お父様が、あなたに会いたいと。…緊張なさらないで。わたくしが、守ってさしあげますわ',
    fight: '最近のあなた、わたくしを放っておきすぎではなくて！？ …わたくしだって、寂しいときはありますのよ',
    makeup: '…わたくしも、意地を張りすぎましたわ。…今回だけ、特別に許してさしあげます',
    kiss: '…っ。…淑女の唇を奪うなんて、責任、とっていただきますわよ',
    future: '家のことも、絵のことも…。あなたとなら、全部選べる気がしますの',
    anniv: '付き合って{n}ですわね。…お祝いのディナー、予約してありますわ',
    xmas: 'メリークリスマス。…豪華なパーティーより、あなたとふたりのほうがずっと素敵ですわ',
    matsuri: '屋台の焼きそば…はじめて食べますわ。…あなたと一緒なら、なんでもおいしいのね',
    bday: '…どんな宝石より、あなたが選んでくださったものが一番ですわ',
    valentine: '今年は、ちゃんと「本命」と申し上げますわ。…二度は言いませんわよ',
    touch: '…ふ、ふん。…悪くありませんわ',
    touchNo: 'な、何をなさいますの！？ …順序というものがありましてよ！',
    jealous: '他の方とデートなさったそうですわね。…わたくしを、何だと思っていらっしゃるの',
    breakup: '…そう。わたくしを振るなんて、後悔なさいますわよ。…さようなら',
    talks: [
      { q: 'わたくしの新しい絵、ご覧になって？ …正直な感想を', a: [['麗華の絵は、心が見える', 4, 'blush'], ['すごく上手だね', 2, 'smile'], ['よくわからない', -3, 'angry']] },
      { q: '{call}は、わたくしのどこがお好きなの？', a: [['本当は誰より優しいところ', 4, 'blush'], ['きれいなところ', 1, 'smile'], ['お金持ちなところ', -5, 'angry']] },
      { q: '今度の週末、庶民のデートというものを教えてくださる？', a: [['任せて。商店街を食べ歩こう', 4, 'happy'], ['いつもと同じでいいよ', 0, 'normal'], ['麗華には無理だよ', -3, 'angry']] },
    ],
  },
  hiyori: {
    style: 'playful', place: 'rooftop', call2: '{mei}先輩',
    yes: ['…先輩。いま、ひよりの頭の中で、流れ星が百個くらい落ちてます', 'はい！ ひより、先輩の彼女になります！ …宇宙で一番、幸せな地球人です！'],
    no: 'せ、先輩…！ えっと、ひより、まだ交信の準備ができてなくて…。ごめんなさい！',
    callEv: 'これからは「{mei}先輩」って呼んでいいですか？ …名前で呼ぶと、ちょっとだけ近くなる気がします',
    morning: '先輩、おはようございます！ 今日の運勢、ひよりと一緒にいると大吉ですよ！',
    hand: '先輩、手をつなぐと、宇宙人に連れ去られないそうです。…なので、ずっとつないでてください',
    lunch: '屋上でお昼です！ 宇宙食…じゃなくて、普通のおにぎりです。えへへ',
    umbrella: '雨の日は、UFOも休業日です。…なので、先輩の傘に、入れてください',
    home: 'うちの天体望遠鏡、先輩に見せたくて。…お母さんが、すっごくニヤニヤしてます…',
    fight: '…先輩、最近ひよりのこと、ほったらかしです。…ひより、ブラックホールみたいに沈んでます',
    makeup: '…仲直りの儀式です。…ぎゅってしてくれたら、許します',
    kiss: '…今の、宇宙人に見られてたら、どうしましょう。…もう一回、見せつけちゃいますか？',
    future: 'いつか、本物の星を見に行きませんか。…南半球とか、もっと遠くとか。先輩と一緒なら、どこまでも',
    anniv: '付き合って{n}です！ 記念に、ふたりの名前の星を探しましょう！',
    xmas: 'メリークリスマスです、先輩。…サンタさんより、先輩が来てくれるほうが嬉しいです',
    matsuri: '先輩、金魚すくい対決です！ 負けたほうが、勝ったほうの言うこと一個聞く…ですよ？',
    bday: '先輩からのプレゼント…ひより、宝物ボックスの一番上にしまいます！',
    valentine: '本命の宇宙チョコです。…今年は「なんちゃって」は、なしです',
    touch: 'わ…。先輩の手、ひより専用ですからね',
    touchNo: 'ひゃっ！ …せ、先輩、心の準備が、まだ大気圏外です…！',
    jealous: '…先輩、他の人とデートしたって。…ひより、彼女ですよね？ …ちがいましたか？',
    breakup: '…わかりました。…先輩、ひより、遠くの星に行ってきます。…さよなら',
    talks: [
      { q: '先輩、もし宇宙人に「ひよりを返せ」って言われたら、どうします？', a: [['絶対に渡さない', 4, 'blush'], ['話し合う', 1, 'smile'], ['どうぞどうぞ', -4, 'sad']] },
      { q: '先輩が卒業したら…ひより、ひとりぼっちになっちゃいます', a: [['毎日会いに来るよ', 4, 'happy'], ['メールするよ', 2, 'smile'], ['友達作りなよ', -2, 'sad']] },
      { q: '今夜、流星群なんです。…夜、こっそり見に行きませんか？', a: [['行こう。一緒に願い事しよう', 4, 'happy'], ['寒くない？', 0, 'normal'], ['眠いから無理', -3, 'sad']] },
    ],
  },
  rin: {
    style: 'straight', place: 'shrine', call2: '{mei}',
    yes: ['…っ。…不意打ちは、反則だ', '…ああ。私も、お前が好きだ。…二度は言わんぞ。…いや、何度でも言う'],
    no: '…すまない。いまの私には、生徒会と剣の道がある。…中途半端な返事は、したくないんだ',
    callEv: '…これからは「{mei}」と呼ぶ。…呼んでみると、存外、照れるものだな',
    morning: '…おはよう。風紀の見回りのついでだ。…ついで、だからな',
    hand: '…手。…校内では、校則違反だ。…だから、校門を出たら、な',
    lunch: '…弁当を作ってきた。握り飯ばかりだが…中身は、お前の好きな鮭だ',
    umbrella: '…傘を忘れるとは、たるんでいるぞ。…ほら、入れ。…もっと寄れ',
    home: '父が、お前と一度手合わせしたいそうだ。…手加減は、しないと思う',
    fight: '…最近、私を避けていないか。…はっきり言え。中途半端は、好かん',
    makeup: '…私も、頑固すぎた。…一本、取られたな',
    kiss: '……。…これは、一本、だな。…私の、負けだ',
    future: '卒業したら、警察官を目指す。…背中は、お前に預けたい',
    anniv: '付き合って{n}だ。…手帳に、印をつけてある',
    xmas: '…メリークリスマス。…こういう行事は、苦手だったんだ。お前と会うまでは',
    matsuri: '…浴衣は動きにくいが…お前が手を引いてくれるなら、問題ない',
    bday: '…大切に、する。…ペンギンの隣に、飾る',
    valentine: '…今年は、嘘はつかない。…本命だ',
    touch: '…ん。…悪くない',
    touchNo: '…っ、待て。…順序というものがある',
    jealous: '…他の女子とデートしていたそうだな。…私は、お前を信じていた',
    breakup: '…そうか。…お前の決めたことだ。…私は、振り返らない',
    talks: [
      { q: '…私は、かわいげのない女だろう？', a: [['凛はかわいいよ。誰よりも', 4, 'blush'], ['凛は凛のままでいい', 3, 'smile'], ['まあ、そうかも', -4, 'angry']] },
      { q: '…今度、一緒に稽古をしないか', a: [['手加減なしで頼む', 4, 'happy'], ['お手柔らかに', 1, 'smile'], ['痛いのは嫌だ', -2, 'sad']] },
      { q: '生徒会の仕事が忙しくて…会えない日が続くかもしれん', a: [['終わるまで待ってる', 4, 'blush'], ['手伝うよ', 3, 'happy'], ['じゃあ他の子と遊ぶ', -5, 'angry']] },
    ],
  },
  koharu: {
    style: 'gentle', place: 'street', call2: '{mei}くん',
    yes: ['…ふぇ。…わ、わたしで、いいんですか…？', 'はい…！ こはる、{call}の彼女になります。…毎日、おいしいもの作りますね'],
    no: 'ご、ごめんなさい…！ まだ、どきどきして、ちゃんと考えられなくて…',
    callEv: 'あの…これからは「{mei}くん」って、呼んでもいいですか？ …えへへ、言っちゃった',
    morning: 'おはよう、{call}。…朝ごはん、食べた？ おにぎり、多めに作ってきたの',
    hand: '…手、つないでもいいかな。…お盆を持つより、ずっと緊張する…',
    lunch: '今日は{call}の好きなハンバーグ弁当だよ。…にんじん、残さないでね？',
    umbrella: 'わあ、雨…。…ひとつの傘って、近いね。…えへへ',
    home: 'うちのお父さんが、お店のケーキ全部食べていけって…。ごめんね、張り切っちゃって',
    fight: '…{call}、最近、お店に来てくれないね。…わたし、何かしちゃったかな…',
    makeup: '…ううん、わたしこそ。…仲直りのプリン、作ってきたの',
    kiss: '…っ。…い、今の、お砂糖より甘かった…',
    future: 'いつか、小さなお店を開きたいの。…{call}が一番のお客さんで…ううん、一緒に、やってくれたら',
    anniv: '付き合って{n}だね。…記念日ケーキ、焼いてきたよ',
    xmas: 'メリークリスマス。ブッシュ・ド・ノエル、ふたり用に小さく作ったの',
    matsuri: 'りんご飴、今年は半分こじゃなくて…ひとつのを、一緒に食べよ？',
    bday: 'わたしのために…？ うう、涙でお料理の味がわからなくなりそう…',
    valentine: '今年はチョコケーキ、ホールで焼いちゃった。…全部、{call}の',
    touch: 'えへへ…。あったかいね',
    touchNo: 'きゃっ…！ ご、ごめんね、びっくりしちゃった…',
    jealous: '…{call}、他の子とデートしてたって…。わたし、何が足りなかったのかな…',
    breakup: '…うん。…わかった。…今まで、ありがとう。…おいしいって、言ってくれて',
    talks: [
      { q: '{call}、新作のお菓子、味見してくれる？', a: [['こはるの作るもの、全部好き', 4, 'blush'], ['もう少し甘くてもいいかも', 2, 'smile'], ['甘いもの苦手なんだ', -3, 'sad']] },
      { q: 'わたし、ドジばっかりで…迷惑じゃない？', a: [['そこも好きなところだよ', 4, 'blush'], ['俺がフォローするよ', 3, 'happy'], ['ちょっとね', -4, 'sad']] },
      { q: '今度、一緒にお料理しない？', a: [['教えてほしい', 4, 'happy'], ['食べる係でいい？', 1, 'smile'], ['料理は面倒', -2, 'sad']] },
    ],
  },
  airi: {
    style: 'playful', place: 'rooftop', call2: '{mei}',
    yes: ['…ちょ、待って。それ、台本にないやつ…', 'うん。…あたし、アイドルやめても、{call}の彼女はやめないから！ ファンには、絶対内緒だよ？'],
    no: 'ごめんね。いまの事務所、恋愛禁止なんだ。…それに、まだ{call}のこと、よくわかんないし',
    callEv: 'ねえ、「くん」ってやめていい？ …「{mei}」。…あはは、マネージャーにバレたら怒られちゃう',
    morning: 'おはよ、{call}！ 変装バッチリでしょ？ …隣にいても、誰もアイドルだって気づかないよ',
    hand: '…手、つなご。ステージの上より、ずっと緊張するんだけど。…なんでだろ',
    lunch: 'お昼、屋上で一緒に食べよ！ ロケ弁より、{call}と食べるコンビニのパンのほうがおいしい',
    umbrella: '相合い傘とか…ドラマの撮影みたい。…でも、これはカメラ回ってないんだよね',
    home: 'うちのママ、昔アイドルだったの。…{call}のこと、すっごく品定めしてた…',
    fight: '{call}さぁ、最近あたしのこと、ほったらかしだよね。…テレビの向こうの人と、同じ扱い？',
    makeup: '…あたしも、わがまま言いすぎた。…仲直りの握手会、特別に無料だよ',
    kiss: '…今の、写真に撮られてたら、週刊誌の一面だね。…いいよ、別に',
    future: 'いつかアイドルを卒業したら…普通の女の子として、{call}の隣にいたい',
    anniv: '付き合って{n}！ …あたしの人生で、一番大事なスケジュールだよ',
    xmas: 'メリークリスマス！ 生放送、断ってきちゃった。…{call}といたかったから',
    matsuri: '変装用のお面つけてるけど…ほら、浴衣はちゃんと見て？',
    bday: '…何万人のファンから祝われるより、{call}ひとりのほうが嬉しいって、ずるくない？',
    valentine: 'ファンの子にもあげない、世界にひとつのチョコ。…{call}専用',
    touch: 'へへ…独り占めだね',
    touchNo: 'わっ…！ もう、急にはダメ。…アイドルは、心臓が商売道具なんだから',
    jealous: '他の子とデートしてたんだって？ …あたしより、その子がいいんだ',
    breakup: '…わかった。…笑顔は、得意だから。…ばいばい、{call}',
    talks: [
      { q: '{call}はさ、アイドルのあたしと普通のあたし、どっちが好き？', a: [['どっちも、全部あいりだから', 4, 'blush'], ['普通のあいり', 3, 'smile'], ['アイドルのほう', -2, 'sad']] },
      { q: 'もし熱愛報道とか出ちゃったら…どうする？', a: [['堂々と隣にいる', 4, 'happy'], ['しばらく会わないようにする', 1, 'normal'], ['俺は関係ないって言う', -5, 'angry']] },
      { q: '今度のライブ、見に来てくれる？ …一曲だけ、{call}のために歌うから', a: [['最前列で見てる', 4, 'blush'], ['テレビで見るよ', 1, 'smile'], ['ライブは興味ない', -4, 'sad']] },
    ],
  },
};

// 恋人の節目イベント（絆の高さで順に起きる）
const LOVE_STEPS = [
  { key: 'callEv', title: '名前で呼ばれた日', bond: 0, bg: 'street', opt: { time: 'evening' }, pre: '帰り道。ふと、隣を歩く{name}が立ち止まった。', after: '呼び方が変わった。それだけで、世界が少し違って見えた。' },
  { key: 'hand', title: 'はじめて手をつないだ日', bond: 35, bg: 'street', opt: { time: 'evening' }, pre: '夕暮れの帰り道。ふたりの手が、何度もぶつかる。', after: 'つないだ手の温かさを、ずっと覚えていようと思った。' },
  { key: 'lunch', title: 'ふたりのお弁当', bond: 42, bg: 'rooftop', opt: {}, pre: '昼休み。{name}に屋上へ呼び出された。', after: '弁当箱は、きれいに空っぽになった。' },
  { key: 'umbrella', title: '相合い傘', bond: 50, bg: 'street', opt: { rain: true }, pre: '放課後、急に雨が降り出した。', after: '片方の肩はずぶ濡れだったけど、少しも寒くなかった。' },
  { key: 'home', title: '家に招かれて', bond: 56, bg: 'room', opt: {}, pre: '{name}の家に招かれた。玄関の前で、深呼吸をひとつ。', after: '帰り際、{name}の家族に「また来てね」と言われた。' },
  { key: 'fight', title: 'はじめてのケンカ', bond: 62, bg: 'street', opt: { time: 'evening' }, pre: 'ささいなことで、言い合いになってしまった。', after: '' },
  { key: 'kiss', title: 'ファーストキス', bond: 70, bg: 'night', opt: {}, pre: '夜。街の明かりが、ふたりを照らしている。', after: 'その夜は、なかなか眠れなかった。' },
  { key: 'future', title: 'ふたりの未来', bond: 82, bg: 'clocktower', opt: { time: 'evening' }, pre: '時計台の丘で、{name}が遠くを見つめていた。', after: '鐘が鳴るのは、まだ少し先。でも、答えはもう決まっている気がした。' },
];

// 恋人からのおねだり（受けるか断るかは自分で決める）
const REQUESTS = [
  { ask: '今週、一緒にテスト勉強しない？', yes: '肩を並べて勉強した。…集中できたかは、聞かないでほしい。', eff: { st: { bun: 3, ri: 3 }, stress: 3, bond: 4 } },
  { ask: '放課後、ちょっとだけ寄り道して帰ろ？', yes: 'クレープを半分こして、遠回りして帰った。', eff: { money: -800, stress: -6, bond: 4 } },
  { ask: 'おそろいのキーホルダー、買いに行かない？', yes: 'おそろいのキーホルダーを、カバンにつけた。', eff: { money: -2000, bond: 6 }, album: 'おそろいのキーホルダー' },
  { ask: '今夜、電話してもいい？ …眠くなるまで', yes: '気づけば、窓の外が明るくなりかけていた。', eff: { stress: 4, bond: 5 } },
  { ask: '写真、一緒に撮ろうよ。…ふたりで写ってるの、まだ少ないから', yes: 'プリクラ機の中で、ぎこちなくピースした。', eff: { money: -400, bond: 5 }, album: 'はじめてのツーショット' },
  { ask: '日曜の朝、一緒に走らない？', yes: '息を切らしながら、ふたりで朝の河川敷を走った。', eff: { st: { sport: 3, guts: 2 }, bond: 4 } },
  { ask: '今度、{name}の好きな映画、教えてほしいな', yes: 'ビデオを借りて、ふたりで観た。途中から、画面より横顔ばかり見ていた。', eff: { st: { trivia: 2, art: 2 }, bond: 4 } },
];

// 恋人デートのスキンシップ
const TOUCHES = [
  { label: '手をつなぐ', need: 25 },
  { label: '腕を組む', need: 45 },
  { label: '頭をなでる', need: 55 },
  { label: 'ぎゅっと抱きしめる', need: 68 },
  { label: 'キスする', need: 78, kiss: true },
];
const LOVER_SPOTS = [
  { id: 'home', name: 'おうちデート', memo: 'はじめてのおうちデート', cost: 0, bg: 'room', line: 'ふたりきりの部屋。…なんだか、いつもより声が小さくなる。' },
  { id: 'nightview', name: '夜景を見に行く', memo: 'ふたりで見た夜景', cost: 500, bg: 'night', line: '高台から、街の明かりを見下ろした。' },
  { id: 'clock', name: '時計台の丘で夕日', memo: '時計台の丘の夕日', cost: 0, bg: 'clocktower', opt: { time: 'evening' }, line: '時計台の丘。夕日が、ふたりの影を長くのばしていく。' },
];

// =====================================================================
//  放課後の自由行動（寄り道）
// =====================================================================
const FREE_PLACES = [
  { id: 'rooftop', name: '屋上', bg: 'rooftop', opt: { time: 'evening' }, who: ['hiyori', 'airi', 'chinatsu'] },
  { id: 'court', name: '中庭', bg: 'school', opt: {}, who: ['yuzuki', 'hiyori', 'rin'] },
  { id: 'library', name: '図書室', bg: 'library', opt: {}, who: ['mio', 'yuzuki'] },
  { id: 'town', name: '商店街', bg: 'town', opt: {}, who: ['reika', 'koharu', 'airi'] },
  { id: 'park', name: '中央公園', bg: 'park', opt: {}, who: ['chinatsu', 'airi', 'koharu'] },
  { id: 'shrine', name: '星見神社', bg: 'shrine', opt: {}, who: ['rin', 'mio'] },
  { id: 'cafe', name: '喫茶店（500円）', bg: 'cafe', opt: {}, cost: 500, who: ['koharu', 'reika'] },
  { id: 'river', name: '河原の帰り道', bg: 'street', opt: { time: 'evening' }, who: ['yuzuki', 'chinatsu', 'rin'] },
];
// [状況, [[選択肢, 効果, 結果]...]]   効果: {st, stress, money, aff(その場の全員でなくランダム1人)}
const FREE_EVENTS = {
  rooftop: [
    ['屋上のフェンスぎわで、誰かの書きかけのラブレターが風に飛ばされそうになっている。', [['拾って、そっと元の場所に戻す', { stress: -4 }, 'なんだか、いいことをした気分だ。'], ['中身を読んでしまう', { st: { trivia: 2 }, stress: 3 }, '…読まなきゃよかった。宛名が健太だった。'], ['見なかったことにする', {}, '風が、手紙を校舎のほうへ運んでいった。']]],
    ['夕焼けがきれいだ。ひとりでぼんやり眺めた。', [['大声で叫んでみる', { st: { guts: 3 }, stress: -6 }, '「うおおおお！」 …少し、すっきりした。'], ['スケッチする', { st: { art: 3 }, stress: -2 }, 'オレンジ色の空を、ノートの端に描きとめた。'], ['考えごとをする', { st: { bun: 2 }, stress: -3 }, 'これからのことを、少しだけ考えた。']]],
  ],
  court: [
    ['中庭の木に、子猫が登って下りられなくなっている。', [['木に登って助ける', { st: { sport: 2, guts: 2 } }, '子猫を抱えて飛び降りた。…見ていた女子たちが拍手してくれた。'], ['先生を呼びに行く', { st: { bun: 1 } }, '用務員さんが脚立で助けてくれた。'], ['エサで誘う', { st: { trivia: 2 }, money: -200 }, 'パンの耳で、子猫は自分で下りてきた。']]],
    ['花壇の前で、園芸部が人手不足で困っている。', [['手伝う', { st: { guts: 2, looks: 1 }, stress: 2 }, '泥だらけになったけど、花壇がきれいになった。'], ['花の名前を教わる', { st: { trivia: 3 } }, 'パンジーとビオラの違いを覚えた。'], ['素通りする', {}, '…少し、後ろめたい。']]],
  ],
  library: [
    ['図書室の隅で、難しそうな参考書を見つけた。', [['腰を据えて読む', { st: { bun: 3, ri: 2 }, stress: 4 }, '閉館まで読みふけった。'], ['パラパラめくる', { st: { trivia: 2 } }, '豆知識をいくつか覚えた。'], ['昼寝する', { stress: -7 }, '…気づいたら、図書委員に起こされていた。']]],
    ['返却ボックスに、恋の詩が書かれたメモがはさまっていた。', [['返事を書いてはさんでおく', { st: { bun: 3 } }, '翌週、メモに「ありがとう」と書き足されていた。'], ['司書さんに届ける', {}, '持ち主はわからなかった。'], ['そっと戻す', { stress: -2 }, '誰かの恋がうまくいくといい。']]],
  ],
  town: [
    ['商店街の福引きをやっている。（300円）', [['回す！', { money: -300, lottery: true }, ''], ['やめておく', {}, '堅実なのも、大事だ。']]],
    ['ショーウィンドウに、自分の姿が映っている。', [['髪型を研究する', { st: { looks: 3 } }, '鏡の前で前髪と格闘した。'], ['古着屋をのぞく', { st: { looks: 2 }, money: -1000 }, 'いい感じのシャツを見つけた。'], ['ゲームセンターに寄る', { st: { trivia: 1 }, stress: -8, money: -500 }, '格闘ゲームで連勝した。']]],
  ],
  park: [
    ['公園で、小学生がサッカーをしている。ボールが転がってきた。', [['一緒に混ざる', { st: { sport: 3 }, stress: -4 }, '本気でやったら、なぜか子どもたちに尊敬された。'], ['蹴り返す', { st: { sport: 1 } }, '…思ったより、遠くに飛んだ。'], ['ベンチで本を読む', { st: { bun: 2 } }, '静かな夕方だった。']]],
    ['ベンチに財布が落ちている。', [['交番に届ける', { st: { guts: 2 }, stress: -3 }, 'お巡りさんに褒められた。…持ち主から、後日お礼の手紙が来た。'], ['持ち主を探して待つ', { stress: 2, st: { guts: 1 } }, '30分後、おばあさんが探しに来た。何度も頭を下げられた。'], ['…見なかったことにする', { stress: 4 }, 'なんだか、一日じゅう落ち着かなかった。']]],
  ],
  shrine: [
    ['星見神社の境内は、しんと静まり返っている。', [['お参りする（100円）', { money: -100, omikuji: true }, ''], ['石段をダッシュで往復する', { st: { guts: 3, sport: 1 }, stress: 3 }, '足がガクガクになった。'], ['鳥居の前で深呼吸する', { stress: -6 }, '心が、少し軽くなった。']]],
    ['神主さんに、境内の掃除を頼まれた。', [['引き受ける', { st: { guts: 2 }, stress: 1 }, 'お礼に、甘酒をごちそうになった。'], ['神社の歴史を聞く', { st: { trivia: 3, bun: 1 } }, '時計台の鐘と、この神社には古い縁があるらしい。'], ['急いでいると断る', {}, '神主さんは、にこにこと見送ってくれた。']]],
  ],
  cafe: [
    ['喫茶店の窓ぎわの席。コーヒーのいい香りがする。', [['宿題を片づける', { st: { ri: 2, bun: 2 } }, 'はかどった。'], ['マスターと話す', { st: { trivia: 3 }, stress: -3 }, 'マスターの若いころの恋の話を聞いた。'], ['ぼーっとする', { stress: -8 }, '時間が、ゆっくり流れていった。']]],
    ['隣の席の大学生が、ギターの話をしている。', [['話に加わる', { st: { art: 3 }, stress: -2 }, 'コードを三つ教わった。'], ['聞き耳を立てる', { st: { trivia: 2 } }, '大学生活は、楽しいらしい。'], ['気にせず読書', { st: { bun: 2 } }, '一冊読み終えた。']]],
  ],
  river: [
    ['河原で、健太がひとりで石を投げている。', [['声をかける', { stress: -5, kenta: true }, ''], ['水切りで勝負する', { st: { sport: 1, guts: 1 }, stress: -4 }, '7回跳ねた。健太が悔しがった。'], ['そっとしておく', {}, '…あいつにも、何かあったんだろう。']]],
    ['夕焼けの河原。土手を、ゆっくり歩いた。', [['走って帰る', { st: { sport: 2 }, stress: 2 }, '家まで走りきった。'], ['寝転んで空を見る', { stress: -6 }, '一番星が見えた。'], ['今日一日を振り返る', { st: { bun: 1, trivia: 1 }, stress: -2 }, '…明日は、もう少しがんばろう。']]],
  ],
};
const OMIKUJI = [['大吉', '「待ち人、すでに近くにあり」', -8], ['吉', '「焦らずとも、縁は実る」', -5], ['小吉', '「小さな努力が、実を結ぶ」', -3], ['末吉', '「機を逃すな」', -2], ['凶', '「足元に気をつけよ」', 3]];

// =====================================================================
//  状態
// =====================================================================
function fixLover(st) {
  if (st.lover === undefined) st.lover = null;
  st.bond = st.bond || 0; st.loveWeek = st.loveWeek ?? -1; st.album = st.album || [];
  st.lstep = st.lstep || 0; st.lstepWeek = st.lstepWeek ?? -99; st.quarrel = st.quarrel ?? -1;
  st.called = st.called || false; st.exes = st.exes || []; st.touchBest = st.touchBest || 0;
  st.loverSeen = st.loverSeen || -1; st.dateSpots = st.dateSpots || [];
  HERO_IDS.forEach(id => { const h = st.h[id]; if (h.rejectWeek === undefined) h.rejectWeek = -99; });
  return st;
}
const isLover = id => S && S.lover === id;
const loverCall = id => (isLover(id) && S.called) ? LOVER[id].call2 : HEROES[id].call;
const loverName = () => HEROES[S.lover].short;
function addBond(v, quiet) {
  if (!S.lover) return;
  const old = S.bond;
  S.bond = clamp(S.bond + v, 0, 100);
  S.h[S.lover].last = S.week; S.loverSeen = S.week;
  if (quiet) return;
  if (v >= 3) { Sound.heart(); UI.hearts(Math.min(12, v + 3)); UI.toast(`♥ ${loverName()}との絆 ${old} → ${S.bond}`); }
  else if (v < 0) { Sound.down(); UI.toast(`${loverName()}との絆が下がった…（${S.bond}）`); }
}
function addMemory(text) {
  if (S.album.some(m => m.t === text)) return;
  const d = D();
  S.album.push({ w: S.week, t: text, who: S.lover });
  UI.toast(`📷 アルバムに「${text}」が加わった`);
}
const weeksText = n => n >= 48 ? `${Math.floor(n / 48)}年` : n >= 24 ? '半年' : `${Math.max(1, Math.round(n / 4))}か月`;
async function ltalk(expr, key, extra) {
  const id = S.lover;
  await talk(id, expr, UI.fmt(LOVER[id][key], { name: HEROES[id].short, ...(extra || {}) }), 'casual');
}

// =====================================================================
//  告白（いつでも）
// =====================================================================
function canConfess(id) {
  const h = S.h[id];
  return h.met && !isLover(id) && !S.exes.includes(id) && !takenBy(id) && S.week - h.rejectWeek >= 10 && h.aff >= 25;
}
function confessChance(id, word, place) {
  const h = S.h[id], L = LOVER[id];
  if (h.aff < 40) return 0.03;
  let p = clamp((h.aff - 40) / 40, 0, 1) * (0.55 + 0.45 * appeal(id));
  p += word === L.style ? 0.15 : -0.05;
  if (place === L.place) p += 0.1;
  if (lonely(id)) p -= 0.2;
  if (h.jealous) p -= 0.15;
  return clamp(p, 0.02, 0.97);
}
async function confess(id) {
  const H = HEROES[id], h = S.h[id];
  UI.hide(); UI.hideHud();
  // 恋人がいるなら、まず自分で決める
  if (S.lover && S.lover !== id) {
    const L = loverName();
    const k = await UI.choose([`${L}と別れて、${H.short}に想いを伝える`, 'やっぱりやめる'], { title: `今は${L}と付き合っている…` });
    if (k !== 0) return false;
    await breakUp(`${H.short}への想いを、抑えきれなかった。`);
  }
  const pl = await UI.choose(CONFESS_PLACES.map(p => ({ label: p.name, value: p })), { title: `${H.short}を、どこに呼び出す？`, cancel: 'やっぱりやめる' });
  if (pl === -1) return false;
  musicLock = 'romance'; Sound.bgm('romance');
  await UI.goto(pl.bg, { ...SEASON(), ...pl.opt });
  await nar(`${pl.name}に、${H.short}を呼び出した。`);
  await talk(id, 'normal', '話って、なに？');
  await nar('心臓の音が、うるさいくらいに聞こえる。');
  UI.hideMsg();
  const wd = await UI.choose(CONFESS_WORDS.map(w => ({ label: w.label, value: w.id })), { title: 'なんて伝える？' });
  await me(CONFESS_WORDS.find(w => w.id === wd).label.replace(/[「」]/g, ''));
  const p = confessChance(id, wd, pl.id);
  await UI.wait(400);
  if (Math.random() < p) {
    const L = LOVER[id];
    UI.show(id, 'surprise', 'uniform'); UI.shake();
    await talk(id, 'blush', L.yes[0]);
    Sound.heart(); UI.hearts(14);
    await talk(id, 'happy', L.yes[1]);
    S.lover = id; S.bond = 30; S.loveWeek = S.week; S.lstep = 0; S.lstepWeek = S.week; S.quarrel = -1; S.called = false; S.loverSeen = S.week;
    h.aff = Math.max(h.aff, 70); h.last = S.week; h.jealous = false;
    UI.hide();
    await nar(`${H.name}と、付き合うことになった！`);
    UI.toast(`♥ ${H.short}が恋人になった！`);
    addMemory(`${H.short}に告白した日（${pl.name}）`);
    musicLock = null;
    return true;
  }
  Sound.bgm('sad');
  await talk(id, 'sad', h.aff < 40 ? 'え…？ ごめん、急にそんなこと言われても…。私たち、まだそんなに話したこともないよね' : LOVER[id].no);
  UI.hide();
  await nar('…ふられてしまった。');
  h.aff = Math.max(5, h.aff - (h.aff < 40 ? 4 : 8)); h.rejectWeek = S.week; h.last = S.week;
  S.stress = clamp(S.stress + 15, 0, 100);
  await kenta('sad', 'ドンマイだ、{mei}。…今はまだ、その時じゃなかったってだけさ。しばらく時間をおいて、自分を磨こうぜ');
  UI.hide();
  musicLock = null;
  return true;
}
async function breakUp(reason) {
  const id = S.lover, H = HEROES[id];
  musicLock = 'sad'; Sound.bgm('sad');
  await UI.goto('street', { time: 'evening' });
  if (reason) await nar(reason);
  await nar(`${H.short}に、別れを告げた。`);
  await talk(id, 'sad', LOVER[id].breakup, 'uniform');
  UI.hide();
  addMemory(`${H.short}と別れた日`);
  S.exes.push(id); S.h[id].aff = 15; S.lover = null; S.bond = 0; S.quarrel = -1; S.called = false;
  S.stress = clamp(S.stress + 10, 0, 100);
  musicLock = null;
}
async function dumped(why) {
  const id = S.lover, H = HEROES[id];
  musicLock = 'sad'; Sound.bgm('sad');
  await UI.goto('street', { time: 'evening' });
  await nar(why);
  await talk(id, 'sad', `…もう、終わりにしよう。${LOVER[id].breakup}`, 'uniform');
  UI.hide();
  await nar(`${H.short}にふられてしまった…。`);
  addMemory(`${H.short}にふられた日`);
  S.exes.push(id); S.h[id].aff = 12; S.lover = null; S.bond = 0; S.quarrel = -1; S.called = false;
  S.stress = clamp(S.stress + 25, 0, 100);
  await kenta('sad', '…{mei}。今日は朝まで付き合ってやる。泣いていいぞ');
  UI.hide();
  musicLock = null;
}

// 他の子とデートしたのがばれる
async function cheatCheck(otherId, chance) {
  if (!S.lover || otherId === S.lover || Math.random() > chance) return;
  S.quarrel = S.week;
  addBond(-18, true);
  UI.toast(`⚠ ${loverName()}にバレてしまった…`);
  S.pendingJealous = true;
}

// =====================================================================
//  恋人：週のはじめ
// =====================================================================
async function loverWeekStart(d) {
  if (!S.lover) return;
  const id = S.lover, L = LOVER[id], H = HEROES[id];
  const n = S.week - S.loveWeek;
  // やきもち（浮気がバレた）
  if (S.pendingJealous) {
    S.pendingJealous = false;
    await UI.goto('hallway', {});
    await nar(`${H.short}が、廊下の向こうからまっすぐ歩いてきた。…目が、笑っていない。`);
    await talk(id, 'angry', L.jealous, 'uniform');
    UI.hide();
    await nar('…ケンカになってしまった。日曜日に、仲直りしないと。');
    return;
  }
  // ケンカが長引くと別れ
  if (S.quarrel >= 0 && S.week - S.quarrel >= 5) return dumped(`${H.short}とケンカしたまま、何週間もたってしまった。`);
  if (S.quarrel >= 0) { UI.toast(`${H.short}とケンカ中…（日曜に仲直りできる）`); return; }
  // ほったらかし
  if (S.week - S.loverSeen >= 6 && S.bond < 25) return dumped(`${H.short}と、もう長いこと話していない。`);
  // 記念日
  if ([4, 24, 48, 96].includes(n)) {
    await UI.goto('park', SEASON());
    await nar(`今日は、${H.short}と付き合って${weeksText(n)}の記念日だ。`);
    await ltalk('happy', 'anniv', { n: weeksText(n) });
    const k = await UI.choose([{ label: 'プレゼントを渡す（3000円）', disabled: S.money < 3000, value: 2 }, { label: '手紙を書いて渡す', value: 1 }, { label: '「ありがとう」と伝える', value: 0 }], { title: '記念日に…' });
    if (k === 2) { S.money -= 3000; await talk(id, 'blush', L.touch, 'casual'); addBond(8); }
    else if (k === 1) { S.st.bun = clamp(S.st.bun + 2, 0, 999); await talk(id, 'blush', '…手紙？ …あとで、ひとりで読むね', 'casual'); addBond(7); }
    else { await talk(id, 'smile', 'うん。…これからも、よろしくね', 'casual'); addBond(4); }
    addMemory(`付き合って${weeksText(n)}の記念日`);
    UI.hide();
    return;
  }
  // 節目イベント
  const step = LOVE_STEPS[S.lstep];
  if (step && S.bond >= step.bond && S.week - S.lstepWeek >= 2 && Math.random() < 0.55) return loveStep(step);
  // 朝の登校
  const r = Math.random();
  if (r < 0.22) {
    await UI.goto('school', SEASON());
    await ltalk('smile', 'morning');
    UI.hide();
    addBond(1, true);
    return;
  }
  // おねだり
  if (r < 0.42) return loverRequest();
}

async function loveStep(step) {
  const id = S.lover, H = HEROES[id], L = LOVER[id];
  UI.toast(`♥ 恋人イベント「${step.title}」`);
  musicLock = 'romance'; Sound.bgm('romance');
  await UI.goto(step.bg, { ...SEASON(), ...step.opt });
  await nar(UI.fmt(step.pre, { name: H.short }));
  const outfit = step.bg === 'room' || step.bg === 'night' ? 'casual' : 'uniform';
  if (step.key === 'fight') {
    await talk(id, 'angry', L.fight, outfit);
    const k = await UI.choose(shuffle([['「ごめん。寂しい思いをさせてた」', 1], ['「そっちだって…！」', -1], ['（黙って抱きしめる）', 2]]).map(o => ({ label: o[0], value: o[1] })));
    if (k > 0) { await talk(id, 'blush', L.makeup, outfit); addBond(k === 2 ? 8 : 6); await nar('ケンカのあとは、前よりもっと近くにいる気がした。'); }
    else { await talk(id, 'sad', '…もういい。今日は、帰る', outfit); S.quarrel = S.week; addBond(-8); UI.hide(); await nar('…仲直りしないと。'); }
  } else if (step.key === 'kiss') {
    await talk(id, 'blush', '…ねえ、{call}', outfit);
    const k = await UI.choose(['（そっと顔を近づける）', '「…そろそろ帰ろうか」']);
    if (k === 0) { UI.hearts(16); await talk(id, 'closed', L.kiss, outfit); addBond(10); }
    else { await talk(id, 'sad', '…うん。そうだね', outfit); addBond(-2); S.lstepWeek = S.week; musicLock = null; UI.hide(); return; } // もう一度チャンスあり
  } else if (step.key === 'callEv') {
    await talk(id, 'blush', L.callEv, outfit);
    S.called = true;
    await talk(id, 'happy', '…{call}。えへへ', outfit);
    addBond(4);
  } else {
    await talk(id, 'blush', L[step.key], outfit);
    if (step.key === 'home') {
      const k = await UI.choose(shuffle([['きちんと挨拶する', 6, 'happy'], ['緊張で何も話せない', 2, 'smile'], ['くつろいでゲームを始める', -2, 'angry']]).map(o => ({ label: o[0], value: o })));
      await talk(id, k[2], k[1] > 3 ? L.touch : k[1] > 0 ? 'ふふ、ガチガチだったね' : 'ちょっと…くつろぎすぎ！', outfit);
      addBond(k[1]);
    } else addBond(6);
  }
  UI.hide();
  if (step.after) await nar(UI.fmt(step.after, { name: H.short }));
  addMemory(step.title);
  S.lstep++; S.lstepWeek = S.week;
  musicLock = null;
}

async function loverRequest() {
  const id = S.lover, H = HEROES[id];
  const rq = pick(REQUESTS);
  await UI.goto('hallway', {});
  await talk(id, 'smile', UI.fmt(rq.ask, { name: '{mei}' }), 'uniform');
  const cost = rq.eff.money ? `（${-rq.eff.money}円）` : '';
  const k = await UI.choose([{ label: `「いいよ」${cost}`, disabled: rq.eff.money && S.money < -rq.eff.money }, '「ごめん、今週は忙しいんだ」']);
  if (k === 0) {
    const e = rq.eff;
    if (e.st) for (const [s, v] of Object.entries(e.st)) S.st[s] = clamp(S.st[s] + v, 0, 999);
    if (e.money) S.money += e.money;
    if (e.stress) S.stress = clamp(S.stress + e.stress, 0, 100);
    UI.hide();
    await nar(UI.fmt(rq.yes, { name: H.short }));
    addBond(e.bond);
    if (rq.album) addMemory(rq.album);
  } else {
    await talk(id, 'sad', 'そっか…。うん、しょうがないよね', 'uniform');
    addBond(-3);
  }
  UI.hide();
}

// =====================================================================
//  恋人：日曜日
// =====================================================================
async function loverSunday(d) {
  const id = S.lover, H = HEROES[id], L = LOVER[id];
  if (S.quarrel >= 0) return makeUp();
  const spots = [
    ...LOVER_SPOTS.map(s => ({ label: s.name, sub: s.cost ? `${s.cost}円` : '無料', disabled: S.money < s.cost, value: { ...s, lover: true } })),
    ...SPOTS.map(sp => { const off = sp.months && !sp.months.includes(d.m); return { label: sp.name, sub: off ? '季節外' : sp.cost ? `${sp.cost}円` : '無料', disabled: off || S.money < sp.cost, value: sp }; }),
  ];
  const sp = await UI.choose(spots, { title: `${H.short}とどこに行く？`, cancel: 'やめる' });
  if (sp === -1) return false;
  S.money -= sp.cost;
  await UI.goto(sp.bg, { season: season(d.m), ...(sp.opt || {}) });
  let total = 2;
  if (sp.lover) {
    await nar(sp.line);
    UI.show(id, 'smile', 'casual');
  } else {
    await nar(`${H.short}と${sp.name}にやってきた。`);
    const like = H.likes.includes(sp.id) ? 'like' : H.dislikes.includes(sp.id) ? 'dislike' : 'normal';
    const [line, ex] = H.spot[like];
    UI.show(id, ex, 'casual');
    await UI.say(H.short, line, { call: loverCall(id), spot: sp.name });
    total += like === 'like' ? 3 : like === 'dislike' ? -2 : 0;
    const acts = ACTIVITIES[sp.id];
    if (acts) {
      UI.hideMsg();
      const k = await UI.choose(acts.map(a => a[0]), { title: `${sp.name}で何をする？` });
      const [, tag, text] = acts[k], T = TASTE[id];
      await nar(text);
      if (T.like.includes(tag) || (tag === 'scary' && T.dislike.includes('scary'))) { await talk(id, 'happy', H.react.good, 'casual'); total += 3; }
      else if (T.dislike.includes(tag)) { await talk(id, 'sad', H.react.bad, 'casual'); total -= 2; }
      else total += 1;
    }
  }
  if (!S.dateSpots.includes(sp.id)) { S.dateSpots.push(sp.id); addMemory(sp.memo || `はじめての${sp.name}デート`); }
  // 恋人同士の会話
  const item = pick(L.talks);
  await talk(id, 'normal', item.q, 'casual');
  const ans = shuffle(item.a);
  const [, sc, ex] = ans[await UI.choose(ans.map(a => a[0]))];
  await talk(id, ex, sc >= 3 ? H.react.good : sc >= 0 ? H.react.mid : H.react.bad, 'casual');
  total += sc;
  // スキンシップ（自分で決める）
  UI.hideMsg();
  const tk = await UI.choose([...TOUCHES.map((t, i) => ({ label: t.label, value: i })), { label: '何もしない', value: -1 }], { title: 'さりげなく…' });
  if (tk >= 0) {
    const t = TOUCHES[tk];
    const kissed = S.lstep > LOVE_STEPS.findIndex(s => s.key === 'kiss');
    if (S.bond >= t.need && (!t.kiss || kissed)) {
      UI.hearts(6 + tk * 2);
      await talk(id, t.kiss ? 'closed' : 'blush', L.touch, 'casual');
      total += 2 + tk;
      if (tk > S.touchBest) S.touchBest = tk;
    } else {
      UI.show(id, 'surprise', 'casual'); UI.shake();
      await talk(id, 'surprise', L.touchNo, 'casual');
      total -= 2;
    }
  }
  const [eline, eex] = total >= 6 ? ['今日、すごく楽しかった。…帰したくないな', 'blush'] : total >= 1 ? H.end.normal : H.end.bad;
  await talk(id, eex, eline, 'casual');
  addBond(Math.max(-6, Math.min(12, total)));
  S.h[id].dates++; S.h[id].lastDate = S.week;
  S.stress = clamp(S.stress - 10, 0, 100);
  UI.hide();
  return true;
}

async function makeUp() {
  const id = S.lover, H = HEROES[id], L = LOVER[id];
  await UI.goto('park', SEASON());
  await nar(`${H.short}を、公園に呼び出した。…まだ、目を合わせてくれない。`);
  UI.show(id, 'angry', 'casual');
  const k = await UI.choose([
    { label: '素直に、心から謝る', value: 'sorry' },
    { label: 'プレゼントを渡す（3000円）', value: 'gift', disabled: S.money < 3000 },
    { label: '手紙を書いてきた', value: 'letter' },
    { label: '言い訳をする', value: 'excuse' },
  ], { title: 'どうやって仲直りする？', cancel: '今日はやめておく' });
  if (k === -1) { UI.hide(); return false; }
  let p = { sorry: 0.55, gift: 0.5, letter: 0.45 + S.st.bun / 1500, excuse: 0.1 }[k] + S.bond / 200;
  if (k === 'gift') S.money -= 3000;
  if (Math.random() < p) {
    await talk(id, 'sad', '……', 'casual');
    await talk(id, 'blush', L.makeup, 'casual');
    S.quarrel = -1; addBond(8);
    UI.hide();
    await nar('仲直りできた。');
    addMemory('はじめての仲直り');
  } else {
    await talk(id, 'angry', k === 'excuse' ? '…言い訳なんて聞きたくない！' : '…まだ、許せない。ごめん', 'casual');
    addBond(-4);
    UI.hide();
    await nar('…まだ、許してもらえなかった。');
  }
  return true;
}

// 季節イベントを恋人と過ごす
async function loverSeason(kind, d) {
  const id = S.lover, H = HEROES[id], L = LOVER[id];
  const title = { fest: '恋人と文化祭', xmas: '恋人とクリスマス', matsuri: '恋人と夏祭り', trip: '恋人と修学旅行' }[kind];
  const outfit = kind === 'matsuri' ? 'yukata' : kind === 'xmas' ? 'casual' : 'uniform';
  musicLock = 'romance'; Sound.bgm('romance');
  if (kind === 'fest') {
    await talk(id, 'happy', '文化祭、一緒に回ろ！ …今年は、堂々と手をつないで歩けるね', outfit);
    await nar(`${H.short}と手をつないで、模擬店をめぐった。クラスメイトの冷やかしが、少しくすぐったい。`);
    const k = await UI.choose(['お化け屋敷に入る', '後夜祭のフォークダンスを踊る', '屋上でふたりで抜け出す']);
    await talk(id, k === 0 ? 'surprise' : 'blush', [L.touchNo, L.touch, L.hand][k], outfit);
  } else if (kind === 'xmas') {
    await UI.goto('night', {});
    await ltalk('blush', 'xmas');
    const k = await UI.choose([{ label: 'プレゼントを渡す（4000円）', disabled: S.money < 4000 }, 'マフラーを半分こする', 'イルミネーションを見に行く']);
    if (k === 0) S.money -= 4000;
    await talk(id, 'happy', L.touch, outfit);
  } else if (kind === 'matsuri') {
    await talk(id, 'happy', L.matsuri, outfit);
    await nar('ドン、と夜空に大きな花火が上がった。');
    const k = await UI.choose(['（花火の下で、手をつなぐ）', '（横顔を見つめる）', '「来年も、一緒に来よう」']);
    await talk(id, 'blush', k === 2 ? 'うん。…約束だよ。来年も、その次も' : L.touch, outfit);
    S.stress = clamp(S.stress - 8, 0, 100);
  } else if (kind === 'trip') {
    await talk(id, 'happy', '自由行動、もちろんふたりで回るよね？', outfit);
    await nar(`${H.short}と、古い町並みを歩いた。縁結びの神社で、ふたりでおみくじを引いた。`);
    const k = await UI.choose(['おみくじを見せ合う', 'おそろいのお守りを買う（1000円）']);
    if (k === 1) { S.money -= 1000; addMemory('京都のおそろいのお守り'); }
    await talk(id, 'blush', L.touch, outfit);
  }
  addBond(7);
  addMemory(title + `（${d.y}年）`);
  S.h[id].last = S.week;
  musicLock = null;
  UI.hide();
}

async function loverBirthday(d) {
  const id = S.lover, H = HEROES[id];
  await UI.goto('room', {});
  await nar(`今日は、恋人の${H.short}の誕生日だ。`);
  const items = H.gifts.map(g => ({ label: g[0], sub: `${g[1]}円`, disabled: S.money < g[1], value: g }));
  items.push({ label: '手作りのケーキ（500円）', sub: '500円', disabled: S.money < 500, value: ['手作りのケーキ', 500, 5] });
  items.push({ label: '何も用意していない', value: 0 });
  const g = await UI.choose(items, { title: 'プレゼントは？' });
  await UI.goto('street', { time: 'evening' });
  if (!g) { await talk(id, 'sad', '…覚えてて、くれなかったんだ', 'casual'); addBond(-10); UI.hide(); return; }
  S.money -= g[1];
  await nar(`${H.short}に「${g[0]}」を渡した。`);
  await ltalk('blush', 'bday');
  addBond(g[2] >= 4 ? 10 : 5);
  addMemory(`${H.short}の誕生日（${d.y}年）`);
  UI.hide();
}

// =====================================================================
//  週末・卒業
// =====================================================================
function loverEndOfWeek() {
  if (!S.lover) return;
  if (S.week - S.loverSeen >= 3) S.bond = clamp(S.bond - 2, 0, 100);
  S.h[S.lover].aff = Math.max(S.h[S.lover].aff, 70);
}

async function loverGraduation() {
  const id = S.lover, H = HEROES[id], L = LOVER[id];
  await nar(`鐘の音の中、${H.short}が丘を駆け上がってきた。`);
  const k = await UI.choose([`${H.short}に、もう一度想いを伝える`, '黙って、隣に立つ'], { title: '鐘が鳴り終わるまでに…' });
  await talk(id, 'normal', '…{call}。ここで、待っててくれたんだね', 'uniform');
  if (k === 0) await me('付き合ってからも、毎日、好きになってた。これからも、ずっと一緒にいたい。');
  if (S.bond >= 60) {
    await talk(id, 'blush', L.future, 'uniform');
    await talk(id, 'happy', '…はい。鐘が鳴り終わっても、ずっと。', 'uniform');
    Sound.heart(); UI.hearts(16);
    UI.hide();
    await nar(`鐘の音が鳴り終わったとき、ふたりの手は、しっかりとつながっていた。\n…アルバムの思い出は、${S.album.filter(m => m.who === id).length}個になっていた。`);
    return `${H.short}恋人エンド ～鐘の下の約束～`;
  }
  Sound.bgm('sad');
  await talk(id, 'sad', '…ねえ。私たち、最近すれ違ってばかりだったね。…卒業しても、このままでいられるのかな', 'uniform');
  UI.hide();
  await nar('鐘の音が、ふたりの間を静かに通りすぎていった。');
  return `${H.short}ほろ苦エンド ～春のすれ違い～`;
}

// =====================================================================
//  アルバム
// =====================================================================
function albumView() {
  return new Promise(res => {
    const rows = S.album.length ? S.album.map(m => { const d = dateOf(m.w); return `<div class="cal-row"><div>${d.y}年 ${d.m}月 第${d.wk}週</div><div class="ev">${UI.escapeHtml(m.t)}</div></div>`; }).join('') : '<div style="text-align:center;opacity:.6">まだ思い出はない。</div>';
    const head = S.lover ? `<div style="text-align:center;margin-bottom:8px">恋人：${HEROES[S.lover].name}　絆 ${S.bond}　付き合って${weeksText(S.week - S.loveWeek)}${S.quarrel >= 0 ? '　<span style="color:#ffb0a0">（ケンカ中）</span>' : ''}<br>恋人イベント ${S.lstep}/${LOVE_STEPS.length}${S.lstep < LOVE_STEPS.length ? `　次：絆${LOVE_STEPS[S.lstep].bond}以上で…？` : ''}</div>` : '<div style="text-align:center;margin-bottom:8px;opacity:.75">恋人はいない。好感度が高い子には、いつでも想いを伝えられる。</div>';
    const ov = UI.overlay(`<div class="panel sheet"><h2>思い出アルバム</h2>${head}${rows}<div class="closebar"><button>とじる</button></div></div>`);
    ov.onclick = e => e.stopPropagation();
    const b = ov.querySelector('.closebar button'); b.focus();
    b.onclick = () => { Sound.select(); UI.closeOverlay(); res(); };
  });
}

// =====================================================================
//  放課後の自由行動
// =====================================================================
async function freeTime(d) {
  UI.hide(); UI.hideHud();
  const items = [{ label: 'まっすぐ帰る', value: null }, ...FREE_PLACES.map(p => ({ label: p.name, value: p, disabled: p.cost && S.money < p.cost }))];
  UI.hideMsg();
  const pl = await UI.choose(items, { title: '放課後。どこかに寄り道する？' });
  if (!pl) return;
  if (pl.cost) S.money -= pl.cost;
  await UI.goto(pl.bg, { ...SEASON(), ...pl.opt });
  // 誰かいる？
  let here = null;
  if (S.lover && S.quarrel < 0 && Math.random() < 0.3) here = S.lover;
  else {
    const c = pl.who.filter(id => S.h[id].met && d.y >= HEROES[id].joinYear);
    if (c.length && Math.random() < 0.55) here = pick(c);
  }
  if (here) return freeMeet(here, pl);
  const [text, opts] = pick(FREE_EVENTS[pl.id]);
  await nar(text);
  UI.hideMsg();
  const [, eff, res] = opts[await UI.choose(opts.map(o => ({ label: o[0], value: opts.indexOf(o) })))];
  await applyFree(eff, res, d);
}
async function applyFree(eff, res, d) {
  const parts = [];
  if (eff.st) for (const [k, v] of Object.entries(eff.st)) { S.st[k] = clamp(S.st[k] + v, 0, 999); parts.push(`${STAT_NAME[k]}+${v}`); }
  if (eff.money) { S.money += eff.money; }
  if (eff.lottery) {
    const r = Math.random();
    const [t, m] = r < 0.03 ? ['特賞！ 温泉旅行券…は未成年なので、商品券1万円分！', 10000] : r < 0.15 ? ['3等！ 商品券2000円分', 2000] : r < 0.45 ? ['5等。ティッシュ…じゃなくて、駄菓子の詰め合わせ', 0] : ['ハズレ。ポケットティッシュをもらった', 0];
    S.money += m; res = `ガラガラ…ポン！ ${t}`;
    if (m) Sound.heart();
  }
  if (eff.omikuji) {
    const [k, t, s] = pick(OMIKUJI);
    S.stress = clamp(S.stress + s, 0, 100);
    res = `おみくじを引いた。…${k}。${t}`;
  }
  if (eff.stress) { S.stress = clamp(S.stress + eff.stress, 0, 100); parts.push(`ストレス${eff.stress > 0 ? '+' : ''}${eff.stress}`); }
  if (eff.kenta) {
    await kenta('sad', '…おう、{mei}か。…いや、ちょっと女の子にふられてな。…ははっ、いつものことだ');
    const k = await UI.choose(['「ラーメン、おごるよ」', '「健太なら次があるって」', '黙って隣に座る']);
    await kenta(k === 0 ? 'happy' : 'smile', k === 0 ? 'マジか！ …お前、いいやつだな。大盛りな！' : k === 1 ? '…だよな！ 次だ、次！' : '…サンキュな。');
    if (k === 0) S.money -= 700;
    UI.hide(); res = '親友との絆が深まった気がする。';
  }
  UI.hud(S, D()); UI.hideHud();
  if (parts.length) { Sound.up(); UI.pop(parts); }
  if (res) await nar(res + (parts.length ? '\n' + parts.join('　') : ''));
}
async function freeMeet(id, pl) {
  const H = HEROES[id];
  UI.show(id, 'surprise', 'uniform');
  await nar(`${pl.name}に、${H.short}がいた。`);
  await talk(id, 'smile', isLover(id) ? 'あ、{call}！ …もしかして、探してくれた？' : 'あ、{call}。こんなところで会うなんて、偶然だね');
  UI.hideMsg();
  const items = [{ label: '話しかける', value: 'talk' }];
  if (isLover(id)) items.push({ label: '一緒に帰ろうと誘う', value: 'home' });
  if (canConfess(id)) items.push({ label: '…想いを伝える', value: 'confess', sub: S.lover ? `（${loverName()}と付き合っている…）` : '' });
  items.push({ label: '軽く手をふって帰る', value: 'bye' });
  const k = await UI.choose(items, { title: `${H.short}と…` });
  if (k === 'talk') {
    if (isLover(id)) {
      const item = pick(LOVER[id].talks);
      await talk(id, 'normal', item.q);
      const ans = shuffle(item.a);
      const [, sc, ex] = ans[await UI.choose(ans.map(a => a[0]))];
      await talk(id, ex, sc >= 3 ? H.react.good : sc >= 0 ? H.react.mid : H.react.bad);
      addBond(Math.round(sc * 0.8));
    } else await smallTalk(id, true);
  } else if (k === 'home') {
    await UI.goto('street', { time: 'evening' });
    UI.show(id, 'smile', 'uniform');
    await nar(`${H.short}と並んで帰った。${S.lstep > 1 ? '自然に、手をつないでいた。' : ''}`);
    await talk(id, 'blush', LOVER[id].touch);
    addBond(4);
  } else if (k === 'confess') {
    await confess(id);
  } else {
    await talk(id, 'normal', 'うん、またね');
    S.h[id].last = S.week;
  }
  UI.hide();
}

// 恋人がいるときは HUD に表示
(function () {
  const _hud = UI.hud;
  UI.hud = (st, di) => {
    _hud(st, di);
    if (st && st.lover) {
      const el = document.querySelector('#hud-date .club') || document.getElementById('hud-date');
      el.insertAdjacentHTML('beforeend', `<span style="color:#ffc0d0">　♥${HEROES[st.lover].short} 絆${st.bond}${st.quarrel >= 0 ? '×' : ''}</span>`);
    }
  };
})();
