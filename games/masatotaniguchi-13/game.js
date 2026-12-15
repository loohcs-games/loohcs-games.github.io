'use strict';
const files=[
 {name:'消えた宝石',lead:'21時15分、食堂車。青い宝石が消えた。21時から発見まで、展示箱の前を通ったのはこの3人だけ。嘘をついているのは犯人ひとりだ。',
 notes:[
 ['掛け時計','針は21時05分で止まっている。車掌によれば、振り子は発車時から動いていない。'],
 ['車窓','トンネル進入から3分間、外は真っ暗だった。室内灯には異常なし。'],
 ['展示箱','宝石を取り出すと、箱の内側にある感光紙が黒くなる。黒い跡の横に小さな数字。拡大して読めないだろうか。'],
 ['新聞','今夜の月の出は20時55分。東の山から、大きな満月が昇るとの記事。'],
 ['通過記録','車掌の記録。銀灯号は21時07分に北岳トンネルに入り、21時10分に抜けた。'],
 ['旅行鞄','留め具に細かい青い粒。指で潰すと絵の具のにおいがする。画家の道具だ。']],
 people:[['画家・牧','21時06分に箱の横でスケッチしてた。東の窓から月が見えたよ。'],['歌手・澪','21時08分ちょうど。窓の外の満月を見ながら、箱の前で歌詞を考えていたわ。'],['医師・結城','21時10分を少し過ぎた頃、トンネルを出たばかりの景色を見た。']],
 q:'証言の時刻に、実際に見えたのは？',choices:['トンネルの闇','東に昇る満月','雪のホーム'],answer:[1,4,0],need:[1,2,4],
 solution:'21時08分はトンネルの中。満月を見たという澪だけが嘘をついた。譜面の背表紙を開くと、青い宝石が転がり落ちた。'},
 {name:'届かない手紙',lead:'22時、郵便車。鍵を開けると、赤い封筒の中身が白紙になっていた。封筒を手にした3人のうち、すり替えた人物だけが嘘をついている。',
 notes:[
 ['施錠時計','21時40分の施錠から22時まで、郵便車の扉は一度も開いていない。投函口もない。'],
 ['車窓','窓は固定式。夜露で外が曇っている。ここから便箋を差し込むのは無理だ。'],
 ['集配箱','奥に赤い封筒。中の白紙には破った跡も折り目もない。封筒は投函前に一度だけ封をされた。'],
 ['赤い封筒','郵便係の印は星形で、封をした時刻は21時38分。封印は切られずに残っていた。'],
 ['印章台帳','21時35分に「丸印から新印に変更」。新しい印の形は記号で記されている。郵便係の署名がある。'],
 ['旅行鞄','赤い封筒と同じ大きさの、予備の白紙が束で入っている。乗客なら誰でも取れる。']],
 people:[['秘書・青木','21時30分、開いた赤い封筒と、署名入りの手紙を預かったよ。'],['郵便係・関','21時38分に中身を見ずに封をして、新しい星の印を押しました。'],['記者・橘','21時32分にはもう星の封印があった。だから僕が中身を替えるなんて不可能だ。']],
 q:'すり替えが起きたのはいつ？',choices:['施錠後、窓から','21時38分の封印より前','封印直後、施錠前'],answer:[2,4,1],need:[0,3,4],
 solution:'21時32分には星の印がまだない。橘は封印前に中身を抜き、嘘の目撃談で時刻をずらした。彼の手帳から署名入りの手紙が見つかった。'},
 {name:'最後の放送',lead:'23時12分、突然の停電。「全員、後ろの車両へ」。車掌を装った声が響いた隙に金庫が開いた。犯人は放送の手段を隠すために嘘をついた。',
 notes:[
 ['電気時計','電気時計は23時12分で停止。非常電源の記録では23時15分まで停電が続いた。'],
 ['車窓','ガラスに映る通路を撮った写真がある。放送中、技師と俳優は食堂車にいた。'],
 ['携帯蓄音機','小さな時計が付いている。針はレコードの最後で止まっている。横のつまみを回すと、カチリとばねの音がした。'],
 ['配線図','備え付けの放送機は列車の主電源だけで作動する。停電時にはマイクもスピーカーも使えない。'],
 ['乗務日誌','車掌は停電中、機関室で復旧に当たっていた。車内放送をした事実はない。'],
 ['旅行鞄','内ポケットに声真似の台本。誰の鞄なのか分かる名札は剥がされている。']],
 people:[['技師・瀬戸','停電は確かにあった。でも声は間違いなく備え付けの放送機から流れたよ。'],['車掌・嶋','停電中はずっと機関室です。私は放送なんてしていません。'],['俳優・野々村','声の直前、ぜんまいがほどけるような音が聞こえたんです。']],
 q:'どうやって停電中に声を流した？',choices:['車掌が生放送した','非常電源で放送した','蓄音機を時刻指定で動かした'],answer:[0,3,2],need:[0,2,3],
 solution:'停電中に放送機は使えない。瀬戸は蓄音機を時刻指定で動かし、車掌に疑いを向けた。金庫から消えた鍵は工具袋の底にあった。'}
];
const interviews=[
 {who:2,item:2,clue:'ルーペを持っているよ。細かなものを調べるなら貸そうか？',tell:'感光紙の横に『21時08分』と刻まれている。これが宝石を取り出した瞬間だ。',tip:'小さな数字を拡大できる人に見せよう。'},
 {who:1,item:4,clue:'印の管理は私の担当です。記号を見れば種類が分かりますよ。',tell:'この記号は星形です。初めて配備されたのは21時35分。それまでは丸い印しかありませんでした。',tip:'郵便係なら、記録に出てきた記号を読めるはずだ。'},
 {who:2,item:2,clue:'舞台の音響も担当しています。音がした道具を見せてください。',tell:'これです！ 音が同じだ。時計と連動してぜんまいで再生する小道具で、設定は23時12分のままです。',tip:'放送直前の音を聞いた人に、音を出す道具を見せよう。'}
];
factories.express=function(idx){
 let f=files[idx],seen=new Set(),heard=new Set(),page='scene',focus=-1,person=-1,evidence=-1,errors=0,detail=f.lead;
 const probe=interviews[idx];let witness=-1,unlocked=false;
 const ready=()=>unlocked&&heard.size===3&&f.need.every(n=>seen.has(n));
 function statement(i){
  witness=i;heard.add(i);
  let t=f.people[i][1]+(i===probe.who?' '+(unlocked?probe.tell:probe.clue):'');
  change('people',f.people[i][0]+'「'+t+'」')
 }
 function presentNote(i){
  if(witness===probe.who&&i===probe.item){
   unlocked=true;chord();ring(154+witness*246,242,100,'#ffd17a');
   change('people','【新証言】'+f.people[witness][0]+'「'+probe.tell+'」');
  }else{
   tone(232,.13,125);change('evidence',f.people[witness][0]+'「'+f.notes[i][0]+'について、私から付け加えられることはありません」')
  }
 }
 const marks=[[674,82],[226,125],[428,296],[245,372],[655,267],[107,321]];
 function change(name,msg){page=name;detail=msg;render()}
 function accuse(stage){
  if(stage===0)change('who','嘘の証言をしたのは誰？');
  if(stage===1)change('proof','「'+f.people[person][0]+'」の証言を直接否定する証拠は？');
  if(stage===2)change('truth',f.q)
 }
 function verdict(i){
  let guess=[person,idx===1&&evidence===3?4:evidence,i],wrong=guess.findIndex((g,n)=>g!==f.answer[n]);
  if(wrong<0){finish(true,max(300,1900+seen.size*100-errors*230),f.solution);return}
  errors++;change('scene',['推理をやり直そう。その人物の証言は現場の記録と両立する。','証言を直接否定できる、時刻や仕組みを示す資料を探そう。','事件の時に使えた手段や、時間の前後を見直そう。'][wrong])
 }
 function render(){
  hud('第'+(idx+1)+'話','証拠 '+seen.size+'/6','証言 '+heard.size+'/3',unlocked?'新証言 ✓':'新証言 ？');
  let items=[],back=['現場へ',()=>change('scene',f.lead)];
  if(page==='scene'){
   items=[['証言を聞く',()=>{witness=-1;change('people','気になる乗客を選び、手帳の証拠を見せてみよう。')},heard.size<3],['手帳',()=>change('notes','集めた証拠を読み返そう。')],['推理する',()=>accuse(0),ready(),!ready()]]
  }else if(page==='people'){
   items=f.people.map(([n],i)=>[(heard.has(i)?'✓ ':'')+n,()=>statement(i),witness===i]);
   if(witness!==-1)items.push(['証拠を見せる',()=>change('evidence',f.people[witness][0]+'に何を見せる？'),!unlocked,!seen.size]);
   items.push(back)
  }else if(page==='evidence'){
   items=[...seen].map(i=>[f.notes[i][0],()=>presentNote(i)]);
   items.push(['証言へ',()=>statement(witness)],back)
  }else if(page==='notes'){
   items=[...seen].map(i=>[f.notes[i][0],()=>inspect(i,'notes')]);if(unlocked)items.push(['新証言',()=>statement(probe.who),true]);items.push(back)
  }else if(page==='who'){
   items=f.people.map(([n],i)=>[n,()=>{person=i;accuse(1)}]);items.push(back)
  }else if(page==='proof'){
   items=[...seen].map(i=>[f.notes[i][0],()=>{evidence=i;accuse(2)}]);items.push(['戻る',()=>accuse(0)],back)
  }else{
   items=f.choices.map((n,i)=>[n,()=>verdict(i)]);items.push(['戻る',()=>accuse(1)],back)
  }
  menu(items,detail);
  let tip=heard.size<3?'光る印を調べよう。3人の話を聞き、気になる人に証拠を見せよう。':!unlocked?probe.tip:ready()?'推理の材料がそろった。手帳で証拠と新証言を確認できる。':'現場にまだ重要な証拠が残っている。';
  hint(page==='scene'?tip:page==='notes'?'金色の印は未調査。':page==='people'||page==='evidence'?(!seen.size?'まずは現場に戻り、金色の印を調べてみよう。':tip):'')
 }
 function inspect(i,p='scene'){focus=i;seen.add(i);change(p,'【'+f.notes[i][0]+'】'+f.notes[i][1]+(unlocked&&i===probe.item?' '+probe.tell:''));tone(549,.1,870);ring(...marks[i],54,'#f4bf75')}
 function draw(){
  rect(0,0,800,480,grad(0,480,'#2b1b39','#78413a','#261f37'));
  for(let i=0;i<800;i+=28)rect(i,0,3,480,'#2f1e30a6');
  for(let y of [11,24,216,227,293])rect(0,y,800,6,'#ba774b');
  rect(35,42,527,168,'#1b162f');rect(43,50,511,152,grad(50,152,'#141942','#3a4381','#eb9977'));
  for(let j=0;j<46;j++)rect(51+j*97%487,54+j*107%121,3,3,'#fff2c5');
  circle(363,100,29,'#ffebc4');c.save();c.beginPath();c.rect(43,53,511,149);c.clip();mountains(197,clock*14,'#313060',95);
  for(let i=0;i<14;i++){let x=44+((i*57-clock*75%592+592)%592);sprite('tree',x,181,6,1,{l:'#27203e',g:'#242044',b:'#141831'})}
  c.restore();
  for(let x of [56,295,535]){rect(x,47,9,158,'#a46c4c');rect(x,48,3,157,'#f8c584')}
  for(let x of [30,454]){poly([[x,40],[x+106,40],[x+62,146],[x+77,204],[x+13,204]],'#71283f',ink,4);rect(x+12,145,52,9,'#d59a55')}
  for(let j=0;j<3;j++){rect(0,244+j*26,800,24,'#762946');rect(0,244+j*26,800,4,'#a64557')}
  circle(674,108,66,'#9e6542',ink,6);circle(674,108,54,'#ffebbd','#503342',5);
  for(let j=0;j<12;j++)circle(674+cos(j*PI/6)*45,108+sin(j*PI/6)*45,3,ink);
  let [hh,mm]=[[9,5],[9,40],[11,12]][idx],aa=(hh+mm/60)*PI/6,bb=mm*PI/30;
  line(674,108,674+sin(aa)*29,108-cos(aa)*29,ink,5);line(674,108,674+sin(bb)*43,108-cos(bb)*43,ink,4);circle(674,108,5,'#c57c40');
  rect(0,316,800,164,'#251a30');poly([[68,295],[725,295],[853,480],[-45,480]],grad(280,200,'#a16041','#633737'),ink,6);
  for(let y of [340,402,464])rect(0,y,800,4,'#44233788');
  rect(41,318,146,94,'#4d2630',ink);rect(50,322,128,84,'#9c5941');rect(86,298,59,24,'#4b2935');for(let x of [66,142]){rect(x,314,15,98,'#4a303b');rect(x-1,355,17,13,'#e7a650')}
  c.save();c.translate(246,382);c.rotate(-.21);rect(-63,-36,142,99,'#ffdab2');for(let j=0;j<7;j++)rect(-48,j*10-19,102-j%3*11,3,'#815553');c.restore();
  rect(605,240,112,117,'#582337');rect(615,241,102,107,'#edc18b');for(let i=1;i<7;i++)rect(622,253+i*12,81,3,'#8c5a45');
  rect(357,293,153,63,'#382038');rect(364,302,139,47,'#9a5d44');rect(422,317,24,27,'#f2c16e');
  if(idx===2){circle(440,278,29,'#150e20','#e7b871',6);circle(440,278,9,'#be6258');line(440,267,473,222,'#fccc60',9);poly([[452,242],[379,228],[460,184],[474,222]],'#c78437');ellipse(418,206,39,15,'#ffd65b')}
  else{rect(351,263,165,37,'#dba35e');rect(356,268,155,24,idx===1?'#ae2c42':'#472644')}
  for(let x of [554,787]){rect(x,0,4,79,'#d4a063');circle(x,101,32,'#ffe08037');circle(x,101,17,'#fff39e');rect(x-24,75,48,12,'#b7793e')}
  if(page==='scene'||page==='notes')marks.forEach(([x,y],i)=>{
   let col=seen.has(i)?'#b3dbcd':'#ffde77';circle(x,y,23+2*sin(clock*4+i),'#1a1838d0',col,3);
   if(seen.has(i))label('✓',x,y,28,col);else star(x,y,16,col,4);
   if(focus===i)ringLocal(x,y,31,'white')
  });
  else{rect(0,0,800,480,'#120e239d');let talk=page==='people'||page==='evidence';label(talk?(page==='people'?'乗客の証言':'証拠を見せる'):'推理編',400,92,42,'#ffdf98');
   f.people.forEach(([n],i)=>{let x=154+i*246;let sel=talk?witness===i:page!=='who'&&person===i;circle(x,242,82,sel?'#77483c':'#25203a',sel?'#ffea84':'#c79861',sel?8:4);if(sel)star(x,141,12,'#ffed9a');sprite('human',x,234,10,i===2?-1:1,{y:['#ad795e','#ae3a5a','#597da3'][i],o:'#4d3551',g:'#e6ac6c',r:'#ddaf62'});label(n,x,373,31,heard.has(i)?'#ffe7a8':'white')})
  }
 }
 render();return{draw,pointer(x,y,k){if(k!=='start'||page!=='scene'&&page!=='notes')return;let i=marks.findIndex(([a,b])=>hypot(a-x,b-y)<51);if(i>=0)inspect(i,page)},get state(){return{page,seen,heard,unlocked}}}
};
