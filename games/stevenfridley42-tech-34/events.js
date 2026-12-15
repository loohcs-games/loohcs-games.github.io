// ===== 旅のできごと =====
// c = { type, mode, danger, month, dest }
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const chance=p=>Math.random()<p;
const pct=p=>Math.round(Math.max(0,Math.min(1,p))*100)+'%';

const EVENTS = [
  { id:'raiders', bad:true, w:c=> c.mode!=='land'?0 : 1.2*c.danger*(c.type==='desert'?1.7:1),
    run:c=>{
      const n=Math.round(ri(4,12)*c.danger), pw=power();
      const pf=pw/(pw+n*1.1), pr=Math.max(0.1,0.25+S.skills.nav*0.1-loadRatio()*0.25);
      const who = c.type==='desert'||c.type==='land' ? 'ストゥ人の略奪者' : '山の盗賊';
      const ransom=Math.max(3,Math.round(S.silver*0.08));
      const ch=[
        { label:'武器をとって戦う', hint:`勝てる見込み ${pct(pf)}`, act:()=>{
          if(chance(pf)){ gainXP('war',2); const loot=ri(1,6); S.silver+=loot; return `激しいもみあいの末、${who}を追い払った！　逃げた連中が落とした銀${loot}シェケルを拾った。`; }
          let t='かなわなかった。'+loseCargoFrac(0.3);
          if(S.guards>0 && chance(0.5)){ S.guards--; t+=' 護衛がひとり深手を負い、隊を去った。'; }
          else if(S.donkeys>0 && chance(0.4)){ t+=' '+loseDonkeys(1); }
          return t; } },
        { label:'ロバを急がせて逃げる', hint:`逃げきる見込み ${pct(pr)}（荷が重いほど難しい）`, act:()=>{
          if(chance(pr)){ gainXP('nav',1); addDelay(1); return '道をはずれて丘の陰に逃げこみ、なんとかまいた。1日遠回りになった。'; }
          return '追いつかれた！　'+loseCargoFrac(0.22); } },
        { label:`銀を渡して見逃してもらう（${ransom}シェケル）`, show:S.silver>=ransom, act:()=>{ S.silver-=ransom; return `銀${ransom}シェケルを渡すと、${who}は笑って去っていった。`; } },
        { label:'荷の一部を差し出す', act:()=>'しかたなく荷をほどいた。'+loseCargoFrac(0.12) },
      ];
      if(S.origin==='amurru') ch.unshift({ label:'遊牧民のことばで呼びかける', hint:'アムル人だけ。見込み 75%', act:()=>{
        if(chance(0.75)){ gainXP('neg',1); return '「われらはヤミナの子。同じ天幕の兄弟だ」——相手の頭は笑い、水を分けてくれた。'+(chance(0.5)?' 帰りぎわに、ある町のうわさも教えてくれた。'+rumorReveal(1):''); }
        return '話は通じたが、相手は欲深かった。'+loseCargoFrac(0.15); } });
      return { title:`${who}だ！`, text:`砂ぼこりの向こうから${n}人ほどの男たちが駆けてくる。弓と棍棒を持ち、荷を狙っているのは明らかだ。`, choices:ch };
    } },

  { id:'sandstorm', bad:true, w:c=> c.mode!=='land'?0 : c.type==='desert'?1.4 : c.type==='land'&&c.month>=3&&c.month<=6?0.4:0,
    run:c=>{ const p=0.35+S.skills.nav*0.11;
      return { title:'砂あらし', text:'西の空が黄色くにごり、熱い風がうなりはじめた。まもなく前も見えなくなるだろう。', choices:[
        { label:'ロバを伏せさせ、野営してやりすごす', hint:'2日おくれる', act:()=>{ addDelay(2); return '天幕をはり、布で口をおおって二晩をすごした。風がやむと、道はすっかり砂にうもれていた。'; } },
        { label:'道しるべの石をたよりに進む', hint:`無事に抜ける見込み ${pct(p)}`, act:()=>{
          if(chance(p)){ gainXP('nav',2); return '石積みの道しるべを一つずつたどり、砂あらしを抜けた！'; }
          addDelay(1); return '方角を見失った。'+(S.donkeys>0&&chance(0.5)?loseDonkeys(1):loseCargoFrac(0.1)); } },
      ]}; } },

  { id:'lame', bad:true, w:c=> c.mode==='land'&&S.donkeys>0 ? 0.8 : 0,
    run:c=>({ title:'ロバが脚をいためた', text:'石を踏んだロバが一頭、後ろ脚を引きずっている。このままでは荷を運べない。', choices:[
      { label:'2日休ませる', hint:'2日おくれる', act:()=>{ addDelay(2); return 'ロバの脚を冷やして休ませた。2日後には、なんとか歩けるようになった。'; } },
      { label:'荷を分けて、ほかのロバに積みかえる', hint:'荷が重すぎれば一部を捨てる', act:()=>{ const t=loseDonkeys(1,true); return 'いためたロバは置いていくしかなかった。'+t; } },
      { label:'油をぬって祈りながら進む', hint:'見込み 50%', act:()=>{ if(chance(0.5)) return 'ふしぎとロバは持ちこたえた。'; return 'やはりだめだった。'+loseDonkeys(1); } },
    ]}) },

  { id:'nomads', bad:false, w:c=> c.mode==='land'&&c.type!=='mountain'?0.9:0,
    run:c=>{ const wp=+(GOODS.wool.base*0.75).toFixed(2);
      return { title:'遊牧民の野営地', text:'黒い天幕がいくつも並び、羊の群れが草をはんでいる。族長が手まねきしている。', choices:[
        { label:`羊毛を買う（1束 ${wp}シェケル、10束まで）`, show:S.silver>=wp, act:()=>{ let n=0; while(n<10 && S.silver>=wp && freeKg()>=GOODS.wool.kg){ S.silver-=wp; addCargo('wool',1,wp); n++; } return n?`羊毛を${n}束買った。町より安い。`:'もう積む場所がなかった。'; } },
        { label:'銀1シェケルを贈り、糧食を分けてもらう', show:S.silver>=1, act:()=>{ S.silver-=1; const a=persons()*6; S.prov+=a; return `乳とチーズと干し肉をたっぷり分けてもらった（糧食 +${a}）。`; } },
        { label:'たき火を囲んで話を聞く', act:()=>'族長は、旅人から聞いた話をしてくれた。'+rumorReveal(1) },
      ]}; } },

  { id:'caravan', bad:false, w:c=> c.mode==='sea'?0:1.0,
    run:c=>({ title:'ほかの隊商とすれちがう', text:'反対から来た隊商が足を止めた。ロバ引きたちがあいさつをかわす。', choices:[
      { label:'相場のうわさを交換する', act:()=>{ gainXP('neg',1); return '隊商の主人と粘土板の覚え書きを見せ合った。'+rumorReveal(2); } },
      { label:'しばらく一緒に進む', hint:'しばらく略奪者に狙われにくくなる', act:()=>{ S.escort=10; return '大きな隊になったので、そう簡単には襲われないだろう。'; } },
    ]}) },

  { id:'lost', bad:true, w:c=> c.mode==='land'&&S.skills.nav<5 ? (5-S.skills.nav)*0.3*(c.type==='desert'?1.6:1) : 0,
    run:c=>{ const d=ri(1,3);
      return { title:'道に迷った', text:'分かれ道をまちがえたらしい。見覚えのない谷に出てしまった。', choices:[
        { label:'来た道をもどる', hint:`${d}日おくれる`, act:()=>{ addDelay(d); gainXP('nav',1); return `もとの道にもどるまで${d}日かかった。この失敗はおぼえておこう。`; } },
        { label:'星を見て方角を決め、まっすぐ進む', hint:`見込み ${pct(0.3+S.skills.nav*0.12)}`, act:()=>{ if(chance(0.3+S.skills.nav*0.12)){ gainXP('nav',2); return '夜空の星を見さだめ、近道を見つけた！'; } addDelay(d+1); return `さらに迷い、${d+1}日をむだにした。`; } },
      ]}; } },

  { id:'official', bad:true, w:c=> c.mode==='land'&&cargoValueBase()>20 ? 0.7 : 0,
    run:c=>{ const v=cargoValueBase(), tax=Math.max(1,+(v*0.03).toFixed(1)), bribe=Math.max(1,+(v*0.012).toFixed(1));
      const pb=0.55+S.skills.neg*0.07, ps=S.skills.scr>=3?0.5+S.skills.scr*0.1:0.15;
      return { title:'王の役人の関所', text:`道の上に柵があり、王の役人と兵が立っている。「荷をあらためる。通るなら税を払え」`, choices:[
        { label:`言われたとおり払う（${tax}シェケル）`, act:()=>{ payOrGoods(tax); return '役人は粘土板に印を押し、通してくれた。'; } },
        { label:`こっそり銀を握らせる（${bribe}シェケル）`, hint:`見込み ${pct(pb)}`, show:S.silver>=bribe, act:()=>{ S.silver-=bribe; if(chance(pb)){ gainXP('neg',1); return '役人は銀を袖にしまい、目をそらした。'; } const fine=+(tax*1.5).toFixed(1); payOrGoods(fine); return `「わいろだと？」役人は怒り、罰として${fine}シェケルを取り立てた。`; } },
        { label:'粘土板の通行証を見せて言いくるめる', hint:`見込み ${pct(ps)}（読み書きが得意なほど有利）`, act:()=>{ if(chance(ps)){ gainXP('scr',2); return '王宮の書記が書いた（ことにした）通行証を読み上げると、役人はしぶしぶ通した。'; } payOrGoods(tax); return 'ごまかしは通じなかった。税を払った。'; } },
      ]}; } },

  { id:'spring', bad:false, w:c=> c.mode==='land'&&(c.type==='desert'||c.type==='land')?0.6:0,
    run:c=>({ title:'泉を見つけた', text:'岩の割れ目から冷たい水がわいている。ロバたちが鼻を鳴らした。', choices:[
      { label:'水をくみ、ひと休みする', act:()=>{ const a=persons()*3+S.donkeys*2; S.prov+=a; return `皮袋をいっぱいにし、ロバにもたっぷり飲ませた（糧食 +${a}）。`; } },
    ]}) },

  { id:'sick', bad:true, w:c=> S.drivers+S.guards>0?0.5:0,
    run:c=>{ const who=S.drivers>0?'ロバ引き':'護衛';
      return { title:`${who}が熱を出した`, text:`${who}のひとりが熱にうなされている。「悪霊のしわざだ」とほかの者たちはおびえている。`, choices:[
        { label:'薬草と油を使って手当てする（銀2シェケル分）', show:S.silver>=2, act:()=>{ S.silver-=2; return '薬草をせんじて飲ませると、2日後には熱が下がった。仲間たちは感謝している。'; } },
        { label:'みんなで休む', hint:'2日おくれる', act:()=>{ addDelay(2); return 'ゆっくり休ませると元気になった。'; } },
        { label:'町まで我慢させる', hint:'去ってしまうかも', act:()=>{ if(chance(0.45)){ if(who==='ロバ引き') S.drivers--; else S.guards--; return `${who}は「もう歩けない」と言って、近くの村に残った。`; } return '歯を食いしばって、ついてきた。'; } },
      ]}; } },

  { id:'stray', bad:false, w:c=> c.mode==='land'?0.35:0,
    run:c=>({ title:'はぐれたロバ', text:'道ばたで、荷鞍をつけたままのロバが草を食べている。持ち主のしるしが焼きつけてある。', choices:[
      { label:'連れていく', act:()=>{ S.donkeys++; return 'ロバが一頭増えた。……持ち主には悪いが。'; } },
      { label:'持ち主をさがす', hint:'1日おくれる。行き先の町で信用が上がる', act:()=>{ addDelay(1); addRep(c.dest,6); const r=ri(1,4); S.silver+=r; return `近くの村で持ち主を見つけた。大喜びで銀${r}シェケルをくれ、行き先の町の知りあいにも話してくれるそうだ。`; } },
    ]}) },

  { id:'flood', bad:true, w:c=> (c.type==='river'&&c.mode==='land'&&c.month<=2)?1.5:0,
    run:c=>{ const p=0.35+S.skills.nav*0.1;
      return { title:'川の増水', text:'山の雪どけ水で、渡るはずの支流が茶色い濁流になっている。', choices:[
        { label:'水が引くのを待つ', hint:'3日おくれる', act:()=>{ addDelay(3); return '3日待つと、浅瀬が見えてきた。'; } },
        { label:'渡し舟を雇う（2シェケル）', show:S.silver>=2, act:()=>{ S.silver-=2; return '渡し守の舟で、ロバも荷も無事に渡った。'; } },
        { label:'浅瀬をさがして渡る', hint:`見込み ${pct(p)}`, act:()=>{ if(chance(p)){ gainXP('nav',1); return '腰まで水につかりながら、なんとか渡りきった。'; } return '流れに足をとられた！　'+(S.donkeys>0?loseDonkeys(1)+' ':'')+loseCargoFrac(0.1); } },
      ]}; } },

  { id:'blizzard', bad:true, w:c=> c.type==='mountain'&&c.mode==='land' ? (isWinterNow()?4:0.3) : 0,
    run:c=>{ const p=0.3+S.skills.nav*0.08;
      return { title:'峠の吹雪', text:'峠道で雪が横なぐりに吹きつける。ロバの背の荷に、みるみる雪が積もっていく。', choices:[
        { label:'岩陰で吹雪がやむのを待つ', hint:'4日おくれ、糧食を多く使う', act:()=>{ addDelay(4); S.prov=Math.max(0,S.prov-persons()*3); return '身を寄せあって4日を耐えた。'+(chance(0.35)&&S.donkeys>0?' 寒さで'+loseDonkeys(1):''); } },
        { label:'このまま峠を越える', hint:`無事の見込み ${pct(p)}`, act:()=>{ if(chance(p)){ gainXP('nav',2); return '凍える足で、なんとか峠を越えた！'; } return '吹雪の中で隊がばらばらになった。'+loseDonkeys(ri(1,2),true)+' '+loseCargoFrac(0.15); } },
      ]}; } },

  { id:'lion', bad:true, w:c=> c.mode==='land'&&c.type!=='mountain'?0.35:0,
    run:c=>{ const p=Math.min(0.9,0.25+S.skills.war*0.1+S.guards*0.08);
      return { title:'ライオンだ！', text:'夜、ロバたちがおびえていななく。暗闇に光る目——ライオンが群れを狙っている。', choices:[
        { label:'たいまつを振りかざして追い払う', hint:`見込み ${pct(p)}`, act:()=>{ if(chance(p)){ gainXP('war',1); return 'たいまつと叫び声で、ライオンは闇に消えた。'; } return S.donkeys>0? 'ライオンは一頭のロバをくわえて去った。'+loseDonkeys(1) : 'ライオンは荷の干し肉を奪って去った。'+(S.prov=Math.max(0,S.prov-10),''); } },
        { label:'火を大きく焚いて、朝まで眠らずに見張る', hint:'1日おくれる', act:()=>{ addDelay(1); S.prov=Math.max(0,S.prov-persons()); return '一晩じゅう火を絶やさなかった。夜明け、ライオンの足あとだけが残っていた。'; } },
      ]}; } },

  { id:'pilgrim', bad:false, w:c=> c.mode!=='sea'?0.4:0,
    run:c=>({ title:'神官の一行', text:`「${CITIES[c.dest].name}の神殿へ行くところです。どうか同行させてください」と、年老いた神官が頼んできた。`, choices:[
      { label:'快く迎え入れる', hint:'糧食を多く使う。行き先で信用が上がる', act:()=>{ S.prov=Math.max(0,S.prov-6); addRep(c.dest,8); S.blessing=Math.max(S.blessing,20); return '神官は道中ずっと祈ってくれた。「神々があなたの隊を守るでしょう」（しばらく災難にあいにくい）'; } },
      { label:'ていねいに断る', act:()=>'神官は残念そうに、別の隊商をさがしに行った。' },
    ]}) },

  { id:'omen', bad:false, w:c=> c.mode!=='sea'?0.3:0,
    run:c=>({ title:'占い師（バールー）', text:'羊の肝臓で神意を読むという占い師が、たき火のそばにすわっている。「銀2シェケルで、商いの吉凶を占ってしんぜよう」', choices:[
      { label:'占ってもらう（2シェケル）', show:S.silver>=2, act:()=>{ S.silver-=2; return '占い師は羊の肝臓を指でなぞり、つぶやいた。'+bestTip(); } },
      { label:'断る', act:()=>'「神々の声を聞かぬ者は……」占い師はぶつぶつ言っている。' },
    ]}) },

  { id:'thief', bad:true, w:c=> 0.45,
    run:c=>{ const p=Math.min(0.9,0.15+S.guards*0.25), amt=Math.min(40,Math.max(1,Math.round(S.silver*0.12)));
      return { title:'夜の盗人', text:'夜中、荷のあたりで物音がした。だれかが銀の袋をさぐっている！', choices:[
        { label:'飛び起きて捕まえる', hint:`見込み ${pct(p+0.15)}`, act:()=>{ if(chance(p+0.15)){ return '盗人は銀を放り出して逃げていった。'; } S.silver=Math.max(0,S.silver-amt); return `間に合わなかった。銀${amt}シェケルが消えていた。`; } },
      ]}; } },

  { id:'tablet', bad:false, w:c=> 0.3,
    run:c=>({ title:'落ちていた粘土板', text:'道ばたに、封筒（粘土のおおい）に入ったままの粘土板の手紙が落ちている。だれかの商売の手紙らしい。', choices:[
      { label:'こっそり読んでみる', hint:'読み書きの力しだい', act:()=>{ if(S.skills.scr>=2){ gainXP('scr',1); return '封を割って読んだ。商人どうしの相場の知らせだ。'+rumorReveal(1); } return 'くさび形の文字がびっしり……さっぱり読めなかった。'; } },
      { label:`${CITIES[c.dest].name}まで届けてやる`, hint:'行き先で信用が上がる', act:()=>{ addRep(c.dest,7); return '持ち主に届けたら、きっと感謝されるだろう。'; } },
    ]}) },

  { id:'army', bad:false, w:c=> c.mode==='land' && warActive() ? 1.2 : 0,
    run:c=>{ const food=['barley','dates','wine','oil'].filter(g=>(S.cargo[g]||0)>0);
      return { title:'行軍する兵隊', text:'槍を持った兵の列が道をふさいでいる。どこかの王の軍が戦場へ向かうところらしい。隊長が声をかけてきた。「食い物はないか。高く買うぞ」', choices:[
        { label:'食べ物を売る（相場の1.6倍）', show:food.length>0, act:()=>{ let got=0, t=[]; food.forEach(g=>{ const n=S.cargo[g]; const p=GOODS[g].base*1.6; got+=n*p; t.push(`${GOODS[g].name}${n}${GOODS[g].unit}`); removeCargo(g,n); }); S.silver+=got; return `${t.join('、')}を売り、銀${fmtN(got)}シェケルを手に入れた！`; } },
        { label:'道をゆずって待つ', hint:'2日おくれる', act:()=>{ addDelay(2); return '兵の列が通りすぎるのを2日待った。'; } },
        { label:'わき道から抜ける', hint:`見込み ${pct(0.4+S.skills.nav*0.1)}`, act:()=>{ if(chance(0.4+S.skills.nav*0.1)) return 'うまく脇道を抜けた。'; return '兵に見とがめられ、荷を「徴発」された。'+loseCargoFrac(0.12); } },
      ]}; } },

  { id:'pasture', bad:false, w:c=> c.mode==='land'&&c.month<=3?0.6:0.15,
    run:c=>({ title:'みどりの草地', text:'春の雨でよく育った草地に出た。ロバたちは夢中で草を食べ、足どりも軽い。', choices:[
      { label:'ロバに好きなだけ食べさせる', act:()=>{ addDelay(-1); S.prov+=S.donkeys*3; return 'ロバたちは元気いっぱい。1日早く進めそうだ。'; } },
    ]}) },

  { id:'heat', bad:true, w:c=> c.mode==='land'&&(c.type==='desert'||c.type==='land')&&c.month>=3&&c.month<=5 ? (c.type==='desert'?1.4:0.5) : 0,
    run:c=>({ title:'焼けつく暑さ', text:'夏の太陽が容赦なく照りつける。皮袋の水がみるみる減っていく。', choices:[
      { label:'昼は休み、夜に進む', hint:'1日おくれる', act:()=>{ addDelay(1); return '月明かりの下を歩いた。涼しいが、時間がかかる。'; } },
      { label:'水をたくさん飲ませて進む', hint:'糧食を多く使う', act:()=>{ const need=persons()*3+S.donkeys*2; if(S.prov>=need){ S.prov-=need; return `たっぷり水を使い、暑さを乗り切った（糧食 -${need}）。`; } S.prov=0; return '水が足りない！ '+(S.donkeys>0?loseDonkeys(1):''); } },
    ]}) },

  { id:'storm', bad:true, w:c=> c.mode==='sea'?2:0,
    run:c=>({ title:'海の嵐', text:'空が暗くなり、大波が船をゆさぶる。船乗りたちが叫ぶ。「荷を捨てて船を軽くしろ！」', choices:[
      { label:'荷の一部を海に捨てる', act:()=>loseCargoFrac(0.15)+' 船は軽くなり、嵐を乗り切った。' },
      { label:'エンキ神に祈って耐える', hint:'見込み 55%', act:()=>{ if(chance(0.55+(S.blessing>0?0.2:0))) return '神に祈りが通じたのか、嵐は静まった。荷はすべて無事だ！'; return '大波が甲板をさらった。'+loseCargoFrac(0.35); } },
    ]}) },

  { id:'meluhha', bad:false, w:c=> c.mode==='sea'?1.2:0,
    run:c=>{ const p=+(GOODS.lapis.base*0.6).toFixed(2);
      return { title:'メルッハの船', text:'東の果てメルッハ（インダス）から来た黒い船と出会った。青く光るラピスラズリを見せてくる。', choices:[
        { label:`ラピスラズリを買う（1シェケル重さ ${p}、30まで）`, show:S.silver>=p, act:()=>{ let n=0; while(n<30&&S.silver>=p){ S.silver-=p; addCargo('lapis',1,p); n++; } return `ラピスラズリを${n}シェケル分買った。`; } },
        { label:'見るだけにする', act:()=>'船乗りたちは聞いたこともないことばで笑っていた。' },
      ]}; } },

  { id:'trader', bad:false, w:c=> 0.4,
    run:c=>{ const g=pick(GOOD_IDS.filter(x=>GOODS[x].kg<=12)), p=+(GOODS[g].base*0.8).toFixed(2), n=ri(5,15);
      return { title:'売りたがりの商人', text:`道づれになった商人が言う。「${GOODS[g].name}を${n}${GOODS[g].unit}、ふつうより安く売るよ。荷が重くてね」`, choices:[
        { label:`買う（1${GOODS[g].unit} ${p}シェケル）`, show:S.silver>=p, act:()=>{ let k=0; while(k<n&&S.silver>=p&&freeKg()>=GOODS[g].kg){ S.silver-=p; addCargo(g,1,p); k++; } return k?`${GOODS[g].name}を${k}${GOODS[g].unit}買った。`:'積む場所がなかった。'; } },
        { label:'断る', act:()=>'「そうかい」商人は肩をすくめた。' },
      ]}; } },
];
