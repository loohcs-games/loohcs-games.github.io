// ===== 史実イベント =====
// id         : 他から呼ぶ名前
// name       : イベント名
// histYear   : 史実で起きた年（マイナスは紀元前）。この年以降のターンで判定される
// histText   : 史実の説明（事実として正確に。自信がなければ「要確認」と書く）
// when       : 起きる条件（なければ必ず起きる）。下の「条件の書き方」を参照
// grace      : 条件を満たすのを待つ年数（省略すると50年）。過ぎると「起きなかった」になる
// missText   : 起きなかったときの説明
// chance     : 条件を満たしたターンに起きる確率(0〜1)。省略すると必ず起きる
// outcomes   : 起きたときの内容のリスト。上から順に調べ、最初に if を満たしたものが選ばれる
//              （if が無いものは「それ以外」）。hist:true は「史実どおりの内容」
//              text=この世界で起きたこと  fx=効果
// choices    : プレイヤーが選べる選択肢（なければ省略）。choiceWhen を満たすときだけ選べる
//
// ◆条件の書き方（when / if / choiceWhen。複数書くと「すべて満たす」）
//   anyTech:'steam'          どこかの国がその技術を持っている
//   playerTech:'steam'       自分の国がその技術を持っている
//   owner:['italia','rome']  その地域をその国が持っている
//   sameOwner:['a','b']      2つの地域を同じ国が持っている
//   playerRegions:'>=3'      自国の地域の数   （playerStability / playerEcon / playerArmy / playerCulture も同じ書き方）
//   atWar:true               自国がどこかと戦争中
//   anyTrade:true            どこかに交易協定がある
//   fn:function(s){ ... }    自由な判定（true/falseを返す）
//
// ◆効果 fx の書き方
//   who:'player' | 'all' | 'rome'(国のid) | 'techholders:steam'(その技術を持つ国)
//   regions:['id',...]       地域を指定すると、その地域と、その持ち主に効く（who は無視）
//   spawn:'mongol'           その国が本拠地(home)に現れる（そこを持っていた国とは戦争になる）。name:'国名' で名前も決められる
//                            ※ふつうの国の出現は data/dynasties.js に書く（そちらは「支配が固いと現れない」などの条件がつく）
//   fx は [ {...}, {...} ] のように複数並べてもよい
//   popPct:-10(人口を%増減) econPct(経済を%増減) stability army culture tech(数値を足す)
var RK = window.RK = window.RK || {};
RK.DATA = RK.DATA || {};

RK.DATA.events = [
  { id:'qin_unify', name:'中国の統一', histYear:-221,
    histText:'前221年、秦が中国を統一した。前202年には漢が成立し、統一国家が続いた。',
    outcomes:[
      { hist:true, if:{ fn:function (s) { var o = s.regions.china_n.owner; return !!o && s.nations[o].stability >= 4; } },
        text:'華北の勢力が中国を統一し、国がまとまった。', fx:{ regions:['china_n'], stability:1, culture:1 } },
      { text:'華北は統一されず、各地の勢力が争いつづけた。', fx:{ regions:['china_n'], stability:-1 } } ] },

  { id:'alexander', name:'アレクサンドロスの東征', histYear:-334,
    histText:'前334年、マケドニアのアレクサンドロス大王が東方遠征を始め、前330年ごろまでにアケメネス朝ペルシアは滅んだ。',
    outcomes:[
      { hist:true, if:{ fn:function (s) { return RK.alive(s, 'persia') && s.nations.persia.stability <= 6 && RK.alive(s, 'greek'); } },
        text:'ギリシア北方から大軍が東へ攻め込み、ペルシアは大きく力を失った。',
        fx:[ { who:'persia', stability:-3, army:-3 }, { who:'greek', army:3, culture:1 } ] },
      { if:{ fn:function (s) { return RK.alive(s, 'persia'); } },
        text:'ペルシアは安定しており、西からの遠征は起きなかった。' },
      { text:'ペルシアはすでになく、東征は起きなかった。' } ] },

  { id:'ashoka', name:'アショーカ王と仏教', histYear:-260,
    histText:'前3世紀半ば、マウリヤ朝のアショーカ王がカリンガを征服したのち、仏教を保護して各地に石柱や詔勅を残した（年代は要確認）。',
    outcomes:[
      { hist:true, if:{ fn:function (s) { return RK.alive(s, 'maurya') && RK.ownedRegions(s, 'maurya').length >= 2; } },
        text:'インドの大国が仏教を保護し、その教えが各地に広まった。', fx:{ who:'maurya', culture:2, stability:1 } },
      { text:'インドに大きな統一国家はできず、仏教は地域の教えにとどまった。' } ] },

  { id:'kinin', name:'奴国王の金印', histYear:57,
    histText:'57年、倭の奴国の使いが後漢に行き、光武帝から印綬を受けたと『後漢書』に記される（福岡県の志賀島で見つかった金印がそれとされる）。',
    outcomes:[
      { hist:true, if:{ fn:function (s) { return RK.alive(s, 'japan') && RK.alive(s, 'han') && !RK.atWar(s, 'japan', 'han'); } },
        text:'日本列島の勢力が中国に使いを送り、交流が始まった。', fx:[ { who:'japan', culture:1, tech:1 }, { who:'han', culture:1 } ] },
      { text:'日本列島と中国の間に公式な交流は生まれなかった。' } ] },

  { id:'carthage', name:'カルタゴの滅亡', histYear:-146,
    histText:'前146年、第三次ポエニ戦争でローマがカルタゴを滅ぼした。その地はローマの属州アフリカになった。',
    outcomes:[
      { hist:true, if:{ owner:['africa','rome'] },
        text:'ローマが北アフリカを支配し、豊かな穀倉地帯を手に入れた。', fx:{ who:'rome', econPct:5 } },
      { text:'北アフリカはローマの手に落ちなかった。' } ] },

  { id:'silkroad', name:'シルクロードの交易', histYear:-139,
    histText:'前139年ごろ、漢の武帝が張騫（ちょうけん）を西方に送り、のちにシルクロードと呼ばれる東西の交流路が開けていった（出発年は要確認）。',
    outcomes:[
      { hist:true, if:{ fn:function (s) { return RK.cond(s, { sameOwner:['china_n', 'tarim'] }) || RK.cond(s, { anyTrade:true }); } },
        text:'東西の交易路がつながり、品物と文化が行き来した。', fx:{ who:'all', econPct:5, culture:1 } },
      { text:'東西の交流は進まなかった。' } ] },

  { id:'augustus', name:'ローマ帝政の成立', histYear:-27,
    histText:'前27年、オクタウィアヌスが「アウグストゥス」の称号を受け、ローマは共和政から帝政へ移った。',
    outcomes:[
      { hist:true, if:{ fn:function (s) { return s.regions.italia.owner === 'rome' && RK.ownedRegions(s, 'rome').length >= 3; } },
        text:'ローマは地中海に広がる大国となり、強い指導者のもとで帝政に移った。', fx:{ who:'rome', stability:1, culture:1 } },
      { text:'ローマは小さな国のままで、帝政への道は開けなかった。' } ] },

  { id:'rome_split', name:'ローマ帝国の東西分割', histYear:395,
    histText:'395年、テオドシウス1世の死後、ローマ帝国は東西に分けて引き継がれた。',
    outcomes:[
      { hist:true, if:{ fn:function (s) { return RK.ownedRegions(s, 'rome').length >= 5; } },
        text:'大きくなりすぎた国は東西に分けて治められ、西側の統治が不安定になった。', fx:{ who:'rome', stability:-1 } },
      { text:'ローマは東西に分けて治めるほど大きくなかった。' } ] },

  { id:'west_fall', name:'西ローマ帝国の滅亡', histYear:476,
    histText:'476年、オドアケルが西ローマ皇帝を退位させ、西ローマ帝国は滅んだ。',
    outcomes:[
      { hist:true, if:{ fn:function (s) { var o = s.regions.italia.owner; return !o || s.nations[o].stability <= 4; } },
        text:'反乱と外からの圧力で、イタリア半島の統治がくずれた。', fx:{ regions:['italia'], popPct:-10, stability:-1 } },
      { text:'イタリア半島の国は安定を保ち、帝国はくずれなかった。' } ] },

  { id:'islam', name:'イスラム教の成立', histYear:622,
    histText:'622年、ムハンマドがメッカからメディナへ移った（ヒジュラ）。この年がイスラム暦の元年にあたる。',
    // 思想の仕組みは今後の段階で追加予定。いまは文化への影響だけ。
    // イスラーム勢力（正統カリフ）が現れるかどうかは data/dynasties.js の arab で決まる（632年ごろ）。
    outcomes:[
      { hist:true, text:'アラビア半島から新しい信仰が広がりはじめた。',
        fx:{ regions:['levant', 'egypt', 'persia', 'mesopot', 'arabia'], culture:1 } } ] },

  { id:'mongol', name:'モンゴル帝国の拡大', histYear:1206,
    histText:'1206年、テムジンがチンギス・ハンとなり、モンゴルが急速に拡大していった。',
    // モンゴル帝国が生まれるかどうかは data/dynasties.js の mongol で決まる。生まれたら、このイベントが起きる
    when:{ fn:function (s) { return RK.alive(s, 'mongol') && RK.dynHappened(s, 'mongol', 'mongol'); } }, grace:100,
    missText:'モンゴル高原をまとめる勢力が現れず、草原からの大遠征は起きなかった。',
    outcomes:[
      { hist:true, text:'モンゴル高原に強力な騎馬の国が生まれ、まわりの地域は大きく傷ついた。',
        fx:[ { who:'mongol', army:4 }, { regions:['steppe_w', 'tarim', 'khorasan', 'china_n', 'manchuria'], popPct:-10, stability:-1 } ] } ] },

  // ペスト（黒死病）は、天災・疫病のデータ（data/disasters.js）に移した（交易でつながった国へ広がる）

  { id:'voyages', name:'大航海時代', histYear:1492,
    histText:'1492年、コロンブスが大西洋を渡ってカリブ海の島に着き、ヨーロッパと新大陸の接触が始まった。',
    when:{ anyTech:'navigation' }, grace:100,
    missText:'遠くへ行く航海術が育たず、大航海時代は始まらなかった。',
    outcomes:[
      { hist:true, text:'遠洋航海の時代が始まり、航海術をもつ国の交易が大きく広がった。',
        fx:{ who:'techholders:navigation', econPct:10, culture:1 } } ] },

  { id:'reformation', name:'宗教改革', histYear:1517,
    histText:'1517年、ルターが「95か条の論題」を発表し、宗教改革が始まった。',
    when:{ anyTech:'printing' }, grace:100,
    missText:'印刷術が広まらず、批判の声は大きな運動にならなかった。',
    outcomes:[
      { hist:true, text:'印刷された文書で新しい考えが広まり、信仰と政治が大きく揺れた。',
        fx:{ who:'techholders:printing', culture:2, stability:-1 } } ] },

  { id:'industrial', name:'産業革命', histYear:1760,
    histText:'1760年代ごろからイギリスで産業革命が始まった（始まりの年は要確認）。工場と機械が社会を変えていった。',
    when:{ anyTech:'steam' }, grace:100,
    missText:'機械の技術が育たず、産業革命は起きなかった。',
    outcomes:[
      { hist:true, text:'蒸気機関や工場が広まり、暮らしと仕事が大きく変わった。',
        fx:{ who:'techholders:steam', tech:2 } } ],
    // 蒸気機関を持つプレイヤーには選択肢が出る
    choiceWhen:{ playerTech:'steam' },
    choices:[
      { label:'工場の発展を優先する', hist:true,
        text:'工場が急増して経済は伸びたが、労働者の不満が高まった。', fx:{ who:'player', econPct:15, stability:-1 } },
      { label:'労働者の暮らしを守る',
        text:'工場の伸びはゆるやかになったが、社会は落ち着いた。', fx:{ who:'player', econPct:5, stability:1 } } ] },

  { id:'revolution', name:'フランス革命', histYear:1789,
    histText:'1789年、フランス革命が始まり、王政や身分制を問い直す動きがヨーロッパに広がった。',
    when:{ anyTech:'science' }, grace:100,
    missText:'近代的な考えが育たず、革命の波は起きなかった。',
    outcomes:[
      { hist:true, if:{ playerStability:'<=5' }, text:'革命の考えが国内にも広がり、不満の声が高まった。', fx:{ who:'player', stability:-1, culture:1 } },
      { text:'あなたの国は安定しており、革命の波は国内にはおよばなかった。', fx:{ who:'player', culture:1 } } ] },

  { id:'wwi', name:'第一次世界大戦', histYear:1914,
    histText:'1914年、サラエヴォ事件をきっかけに第一次世界大戦が始まり、1918年まで続いた。',
    when:{ anyTech:'engine' }, grace:50,
    missText:'大規模な工業力をもつ国が少なく、世界規模の大戦にはならなかった。',
    outcomes:[
      { hist:true, text:'工業の力を総動員した大戦で、各国の人口と経済が大きく傷ついた。',
        fx:{ who:'all', popPct:-4, econPct:-8, army:1, stability:-1 } } ] },

  { id:'depression', name:'世界恐慌', histYear:1929,
    histText:'1929年、アメリカの株価暴落をきっかけに世界恐慌が起き、各国の経済が落ちこんだ。',
    when:{ anyTech:'factory' }, grace:50,
    missText:'大規模な工業が育たず、世界的な恐慌にはならなかった。',
    outcomes:[
      { hist:true, if:{ anyTrade:true }, text:'貿易で結びついた各国に不況が広がった。', fx:{ who:'all', econPct:-15, stability:-1 } },
      { text:'交易のつながりが弱く、不況は広がらなかった。', fx:{ who:'all', econPct:-3 } } ] },

  { id:'wwii', name:'第二次世界大戦', histYear:1939,
    histText:'1939年、ドイツのポーランド侵攻で第二次世界大戦が始まり、1945年まで続いた。',
    when:{ anyTech:'aviation' }, grace:50,
    missText:'航空機の時代にならず、大規模な世界大戦は起きなかった。',
    outcomes:[
      { hist:true, text:'飛行機や新兵器が使われた総力戦で、世界中に大きな被害が出た。',
        fx:{ who:'all', popPct:-5, army:1, stability:-1 } } ] }
];
