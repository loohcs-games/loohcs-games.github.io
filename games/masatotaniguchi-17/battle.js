"use strict";
const Duel=(()=>{
 const C=globalThis.CARDS, has=(c,tag)=>C[c.id].skills.includes(tag);
 const preset=color=>C.filter(c=>c.color===color).flatMap(c=>[c.id,c.id]);
 const valid=arr=>Array.isArray(arr)&&arr.length===24&&arr.filter(id=>id<16).length>=1&&arr.every(id=>Number.isInteger(id)&&C[id]&&arr.filter(x=>id===x).length<=2);
 function shuffled(list,rng) {
   const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[j],a[i]]=[a[i],a[j]]} return a;
 }
 function create(a,b,rng=Math.random,start=0) {
   let uid=0;
   const players=[a,b].map((cards,i)=>{
     if(!valid(cards))throw Error('デッキの枚数が正しくありません');
     const deck=shuffled(cards,rng).map(id=>({id,uid:++uid}));
     const hand=deck.splice(0,5);
     if(!hand.some(c=>c.id<16&&C[c.id].cost<=2)) {
       let j=deck.findIndex(c=>c.id<16&&C[c.id].cost<=2);
       if(j<0&&!hand.some(c=>c.id<16))j=deck.findIndex(c=>c.id<16);
       if(j>=0)[hand[4],deck[j]]=[deck[j],hand[4]];
     }
     return {i,name:i?'CPU':'あなた',hp:20,cap:1,mana:1,charged:false,desk:[],inherit:0,deck,hand,units:[],traps:[],grave:[],pool:[]};
   });
   const s={players,start,turn:start,round:1,step:1,win:null,reason:'',log:[],events:[],links:[],swapped:false};
   log(s,players[start].name+'が先攻');return s;
 }
 function swap(s,uids,rng=Math.random,who=0){
   if(s.swapped||s.step!==1||s.players[who]?.swapped)return false;
   const p=s.players[who],back=p.hand.filter(c=>uids.includes(c.uid));
   p.hand=p.hand.filter(c=>!uids.includes(c.uid)).concat(p.deck.splice(0,back.length));
   p.deck=shuffled([...p.deck,...back],rng);p.swapped=true;
   if(back.length)log(s,p.name+'が手札を'+back.length+'枚交換');return true;
 }
 function log(s,msg){s.log.push({step:s.step,round:s.round,p:s.turn,msg})}
 function event(s,kind,c,p,n=0){s.events.push({kind,id:c?.id,uid:c?.uid,i:p.i,n})}
 function end(s,winner,why){if(s.win===null){s.win=winner;s.reason=why;log(s,s.players[winner].name+'の勝利！　'+why)}}
 function draw(s,p,n=1){
   for(let i=0;i<n&&s.win===null;i++){
     if(!p.deck.length){end(s,1-p.i,p.name+'の山札切れ');return}
     p.hand.push(p.deck.shift());
   }
 }
 function up(p){p.cap=Math.min(8,p.cap+1)}
 function hurt(s,p,n){
   if(n<1||s.win!==null)return;
   p.hp=Math.max(0,p.hp-n);event(s,'hit',null,p,n);log(s,p.name+'に'+n+'ダメージ');
   if(!p.hp)end(s,1-p.i,p.name+'のライフが0になった');
 }
 function heal(s,p,n){
   n=Math.min(n,20-p.hp);if(n<=0||s.win!==null)return;
   event(s,'heal',null,p,n);p.hp+=n;log(s,p.name+'のライフが'+n+'回復');
 }
 function hit(s,p,c,n){
   if(n<=0||c.hp<=0)return 0;
   if(c.shield){c.shield=false;event(s,'block',c,p);log(s,C[c.id].name+'の防壁が防いだ');return 0}
   const loss=Math.min(n,c.hp);c.hp-=n;event(s,'hit',c,p,n);return loss;
 }
 function trigger(s,p,ids) {
   const k=p.traps.findIndex(c=>ids.includes(c.id));if(k<0)return null;
   const [c]=p.traps.splice(k,1);p.grave.push(c);
   event(s,'trap',c,p);log(s,p.name+'の罠「'+C[c.id].name+'」発動！');return c.id;
 }

 const original=c=>({id:c.id,uid:c.uid});
 const on=(p,id)=>p.desk.some(c=>c.id===id&&!c.form);
 const form=(p,id)=>p.desk.some(c=>c.form===id);
 const powers=[24,25,26],three=p=>powers.every(id=>on(p,id));
 const roles=p=>new Set(p.units.map(c=>c.id)).size;
 const strongest=q=>[...q.units].sort((a,b)=>b.atk-a.atk)[0];
 const weaken=(u,n)=>{if(u)u.atk=Math.max(0,u.atk-n)};
 const refill=(p,n)=>p.mana=Math.min(p.cap,p.mana+n);
 const lessonHands=[[17,18,3,33,1],[20,21,7,23,5],[41,10,25,9,43],[28,29,15,12,14]];
 function practice(i){
   const s=create(preset(i),preset((i+1)%4)),p=s.players[0];
   p.deck.push(...p.hand);p.hand=lessonHands[i].map(id=>p.deck.splice(p.deck.findIndex(c=>c.id===id),1)[0]);
   p.mana=p.cap=8;s.swapped=true;s.exercise=i;
   return s;
 }
 function link(s,p,id,title,text){
   const ev={kind:'link',i:p.i,id,title,text,round:s.round};
   s.links.push(ev);s.events.push(ev);log(s,title+'　'+text)
 }
 function collect(s,p,ids){
   const j=p.deck.findIndex(c=>ids.includes(c.id));if(j<0)return;
   const [c]=p.deck.splice(j,1);p.hand.push(c);log(s,p.name+'が「'+C[c.id].name+'」を手札に加えた');return c;
 }
 function remove(s,p,u){
   p.units.splice(p.units.indexOf(u),1);p.grave.push(original(u));event(s,'death',u,p);log(s,C[u.id].name+'が退場');
 }
 function clean(s){
   for(const p of s.players)for(const u of [...p.units])if(u.hp<=0)remove(s,p,u)
 }
 function combine(s,p,id,other,dest){
   const keep=p.desk.find(c=>c.id===id&&!c.form),take=p.desk.find(c=>c.id===other&&!c.form);
   if(!keep||!take)return false;
   p.desk.splice(p.desk.indexOf(take),1);p.grave.push(original(take));keep.form=dest;
   return true;
 }
 function check(s,p){
   const q=s.players[1-p.i];
   for(const u of p.units){
     if(u.done||s.win!==null)continue;
     let title=C[u.id].term,msg='';
     switch(u.id){
       case 0:if(on(p,16)){if(!u.newborn&&!u.double){u.left++;u.double=true}msg='ピン工場で工程を分け、スミスが2回攻撃できる。'}break;
       case 1:if(on(p,16))msg='ピン工場の余剰を持ち主が取得。マルクスの攻撃でマナを回復。';break;
       case 2:if(on(p,19)){refill(p,2);draw(s,p);msg='公共事業の支出が次の需要を生む。2マナ回復し1枚引いた。'}break;
       case 3:if(combine(s,p,17,18,1)){
         u.atk+=2;if(u.newborn&&!u.stalled){u.newborn=false;u.left=1}
         msg='携帯電話とインターネットの新結合で、スマートフォンが市場に登場。';
       }break;
       case 5:if(on(p,22)){p.units.forEach(v=>v.shield=true);msg='一つのイデアを共有し、味方全員が防壁を得た。'}break;
       case 7:if(combine(s,p,20,21,2)){
         u.atk+=2;if(u.newborn&&!u.stalled){u.newborn=false;u.left=1}
         title='止揚';msg='対立する二つの主張を統合。ジンテーゼは双方の効果を保つ。'
       }break;
       case 9:if(on(p,27)){u.shield=true;heal(s,p,3);msg='市民の権利を守る政府。ロックが防壁を得てライフを3回復。'}break;
       case 10:if(three(p)){p.units.forEach(v=>v.shield=true);title='三権分立';msg='行政・立法・司法の相互監視。味方全員に防壁、直接攻撃は1回最大2。'}break;
       case 13:if(on(p,30)){const n=roles(p);p.units.forEach(v=>v.hp+=n);msg='分業で異なる役割が結びつく。味方全員の体力＋'+n+'。'}break;
       case 14:if(on(p,28)&&q.units.length){const target=strongest(q);weaken(target,2);msg='学校の時間割と訓練が行動を整える。'+C[target.id].name+'の攻撃−2。'}break;
       case 15:if(on(p,28)&&on(p,29)){
         p.inherit++;if(u.newborn&&!u.stalled){u.newborn=false;u.left=1}
         msg='学校が家庭由来の文化を評価。次に出す人物に攻撃と体力を＋2。'
       }break;
     }
     if(msg){u.done=true;link(s,p,u.id,title,msg)}
   }
 }
 function put(s,p,c){
   const u=original(c);p.desk.push(u);event(s,'base',u,p);
   switch(c.id){
     case 17:heal(s,p,2);break;
     case 18:case 23:case 27:case 29:draw(s,p);break;
     case 19:up(p);break;
     case 22:if(p.units.length)[...p.units].sort((a,b)=>a.hp-b.hp)[0].shield=true;break;
     case 24:up(p);refill(p,1);break;
     case 25:collect(s,p,[42]);break;
     case 26:collect(s,p,[43]);break;
     case 31:if(p.units.length>=2)p.units.forEach(v=>v.atk++);break;
   }
 }
 function putPower(s,p,n){
   for(const id of powers){
     if(!n||p.desk.length===3)return;
     if(on(p,id))continue;
     const j=p.deck.findIndex(c=>c.id===id);if(j<0)continue;
     put(s,p,p.deck.splice(j,1)[0]);log(s,C[id].name+'を設置');n--;
   }
 }
 function summon(s,p,q,c){
   const d=C[c.id],swift=has(c,'速攻');
   const u={...original(c),hp:d.hp,atk:d.atk,left:swift?1:0,newborn:!swift,shield:false,done:false,double:false};
   if(p.inherit){u.atk+=2;u.hp+=2;p.inherit--;log(s,C[c.id].name+'が文化的再生産の効果を継承した')}
   if(on(p,20)||form(p,2))u.hp++;
   if(on(p,21)||form(p,2))weaken(strongest(q),1);
   if(on(p,28)&&on(p,29))u.atk++;
   if(on(p,30)&&p.units.some(x=>x.id!==c.id))u.hp++;
   p.units.push(u);event(s,'summon',u,p);
   switch(c.id){
     case 4:if(collect(s,p,[39]))link(s,p,4,'対話','ソクラテスの問い返しから「アポリア」を手札へ。');break;
     case 6:if(q.traps.length){const tr=q.traps.shift();q.grave.push(tr);link(s,p,6,'方法的懐疑','伏せてあった「'+C[tr.id].name+'」を取り除いた。')}break;
     case 8:if(!p.desk.length){u.atk+=2;link(s,p,8,'自然状態','資料を置く前にルソーを出し、攻撃力＋2。')}break;
     case 10:putPower(s,p,1);break;
     case 11:{
       const donors=p.units.filter(v=>v!==u&&v.atk>0);for(const v of donors){v.atk--;u.atk++}
       u.shield=true;
       if(donors.length)link(s,p,11,'主権の集中','ほかの味方からホッブズへ攻撃力を'+donors.length+'移し、守りを集中した。');break;
     }
     case 12:if(collect(s,p,[46]))link(s,p,12,'ドラマトゥルギー','ゴフマンが電車での振る舞いに着目。「儀礼的無関心」を手札へ。');break;
   }
   check(s,p);check(s,q);
   const trap=trigger(s,q,[39,47]);
   if(trap===39){u.left=0;u.newborn=true;weaken(u,1);u.stalled=true}
   else if(trap===47)weaken(u,2);
 }
 function spell(s,p,q,c,t){
   p.grave.push(c);
   if(trigger(s,q,[43])!==null)return;
   event(s,'spell',c,p);
   switch(c.id){
     case 32:collect(s,p,[17]);collect(s,p,[18]);break;
     case 33:t.atk+=2;if(form(p,1)){t.left++;t.newborn=false;link(s,p,33,'アプリストア','スマートフォンを使う新しい市場が開いた。攻撃回数＋1。')}break;
     case 36:q.units.splice(q.units.indexOf(t),1);q.hand.push(original(t));draw(s,p);draw(s,q);break;
     case 37:collect(s,p,[20]);collect(s,p,[21]);break;
     case 40:collect(s,p,[8,9,11]);break;
     case 41:putPower(s,p,2);break;
     case 44:if(on(p,28)){t.atk=0;link(s,p,44,'規律訓練','学校を通じた規律訓練。'+C[t.id].name+'の攻撃を0にした。')}else weaken(t,2);break;
     case 45:{
       const unit=p.grave.filter(v=>v.id<16).sort((a,b)=>C[b.id].cost-C[a.id].cost)[0];
       p.grave.splice(p.grave.indexOf(unit),1);
       if(on(p,29)&&p.units.length<3)summon(s,p,q,unit);else p.hand.push(unit);
       break;
     }
   }
 }
 function attack(s,p,q,u,t){
   u.left--;
   log(s,C[u.id].name+'が'+(t?C[t.id].name+'を攻撃':'直接攻撃'));event(s,'attack',u,p);
   const ids=t?[38,35]:[38,42,46];if(u.atk>=4)ids.push(34);
   const trap=trigger(s,q,ids);
   if(trap===34){weaken(u,2);return}
   if(trap===35){t.hp++;return}
   if(trap===38)return;
   if(trap===42){heal(s,q,1);return}
   if(trap===46){draw(s,q);return}
   if(t){hit(s,q,t,u.atk);hit(s,p,u,t.atk)}
   else{
     if(three(q)&&u.atk>2)log(s,'三権の相互監視で直接攻撃を2に抑えた');
     hurt(s,q,three(q)?Math.min(u.atk,2):u.atk)
   }
   if(u.id===1&&on(p,16)){refill(p,2);log(s,'剰余価値でマナを2回復')}
   clean(s);
 }
 function pass(s){
   s.turn=1-s.turn;s.step++;s.round=Math.ceil(s.step/2);
   const p=s.players[s.turn];p.charged=false;p.mana=p.cap;
   for(const c of p.units){
     c.double=c.id===0&&on(p,16);c.left=c.double?2:1;c.newborn=false;c.stalled=false;
   }
   draw(s,p,s.step===2?1:2);
   if(s.win===null)log(s,p.name+'のターン');
 }
 function reason(p,q,c){
   const d=C[c.id];
   if(d.cost>p.mana)return 'マナがあと'+(d.cost-p.mana)+'必要';
   if(c.id<16&&p.units.length>=3)return '人物は3人まで';
   if(d.type==='資料'&&on(p,c.id))return '同じ資料が場にあります';
   if(d.type==='罠'&&p.traps.length>=2)return '罠は2枚まで';
   if(c.id===33&&!p.units.length)return '強化できる味方がいません';
   if([36,44].includes(c.id)&&!q.units.length)return '対象にできる敵がいません';
   if(c.id===45&&!p.grave.some(v=>v.id<16))return '墓地に人物がいません';
   if(c.id===41&&p.desk.length>=3)return '資料の空き枠が必要';
   const need={32:[17,18],37:[20,21],40:[8,9,11],41:powers.filter(id=>!on(p,id))}[c.id];
   if(need&&!p.deck.some(x=>need.includes(x.id)))return '山札に対象のカードがありません';
   return '';
 }
 function options(s){
   if(s.win!==null)return [];
   const p=s.players[s.turn],q=s.players[1-s.turn],a=[];
   for(const c of p.hand){
     if(!p.charged&&p.cap<8)a.push({kind:'charge',uid:c.uid});
     if(reason(p,q,c))continue;
     let ids=[null];
     if(c.id===33)ids=p.units.map(v=>v.uid);
     if(c.id===36||c.id===44)ids=q.units.map(v=>v.uid);
     if(C[c.id].type==='資料'&&p.desk.length===3)ids=p.desk.map(v=>v.uid);
     for(const t of ids)a.push({kind:'play',uid:c.uid,t});
   }
   const guards=q.units.filter(v=>has(v,'守護'));
   const ids=guards.length?guards.map(x=>x.uid):[...q.units.map(x=>x.uid),-1];
   for(const v of p.units)if(v.left&&v.atk>0)for(const t of ids)a.push({kind:'attack',uid:v.uid,t});
   a.push({kind:'pass'});return a;
 }
 function act(s,action){
   const a=options(s).find(o=>o.kind===action?.kind&&o.uid===action.uid&&(o.t??null)===(action.t??null));
   if(!a)return false;
   s.events=[];s.swapped=true;
   const p=s.players[s.turn],q=s.players[1-s.turn],t=[...p.units,...q.units,...p.desk].find(x=>x.uid===a.t);
   if(a.kind==='pass')pass(s);
   else if(a.kind==='attack')attack(s,p,q,p.units.find(x=>x.uid===a.uid),t);
   else{
     const c=p.hand.splice(p.hand.findIndex(x=>x.uid===a.uid),1)[0],d=C[c.id];
     if(a.kind==='charge'){
       p.pool.push(c);up(p);p.mana++;p.charged=true;event(s,'charge',c,p);
       log(s,p.name+'がマナをチャージ');
     }else{
       p.mana-=d.cost;
       if(d.type==='罠'){p.traps.push(c);event(s,'set',null,p);log(s,p.name+'が罠を伏せた')}
       else{
         log(s,p.name+'が「'+d.name+'」を'+(c.id<16?'召喚':c.id<32?'設置':'発動'));
         if(c.id<16)summon(s,p,q,c);
         else if(c.id<32){
           if(t){p.desk.splice(p.desk.indexOf(t),1);p.grave.push(original(t));log(s,'資料「'+label(t)+'」を入れ替えた')}
           put(s,p,c);
         }else spell(s,p,q,c,t);
         check(s,p);
       }
     }
   }
   return true;
 }
 function label(c){return c.form===1?'スマートフォン':c.form===2?'ジンテーゼ':C[c.id].name}


 // The opponent uses its own hand and the public positions only.
 function decide(s,level=1,rng=Math.random){
   const p=s.players[s.turn],q=s.players[1-s.turn],a=options(s);
   const ready=p.units.filter(v=>v.left>0),face=ready.reduce((n,x)=>n+x.atk*x.left,0);
   const guards=q.units.filter(x=>has(x,'守護')),enemies=q.units;
   const val=u=>u.atk*1.4+u.hp*.6+(u.shield?2:0)+(has(u,'守護')?2:0);
   const own=id=>p.hand.some(v=>v.id===id)||p.units.some(v=>v.id===id)||on(p,id);
   const links=id=>C[id].rel.filter(own).length;
   const score=o=>{
     if(o.kind==='pass')return 0;
     const c=(o.kind==='attack'?p.units:p.hand).find(x=>x.uid===o.uid);
     const id=c.id,d=C[id],t=[...p.units,...enemies,...p.desk].find(x=>x.uid===o.t);
     if(o.kind==='attack'){
       if(!t)return c.atk>=q.hp&&!three(q)?200:face>=q.hp&&!three(q)?95:7+(three(q)?Math.min(c.atk,2):c.atk)+(q.hp<=8?4:0);
       const kill=!t.shield&&c.atk>=t.hp,die=!c.shield&&c.hp<=t.atk;
       let n=5+(kill?val(t)*1.4:t.shield?2-c.atk*.4:Math.min(c.atk,t.hp))-(die?val(c)*.8:Math.min(c.hp,t.atk)*.38);
       if(kill&&!die)n+=8;if(guards.length)n+=6;if(p.hp<8&&kill)n+=4;return n;
     }
     if(o.kind==='charge'){
       if(p.cap>=7||p.hand.length===1&&d.cost<=p.mana)return -10;
       const dup=p.hand.some(h=>h!==c&&h.id===id)||on(p,id);
       return (p.cap<4?33:p.cap<6?16:7)-(id<16?9:2)-links(id)*2+(dup?7:0)-(id<16&&!p.units.length?7:0);
     }
     let n=13+d.cost*.9;
     if(id<16){
       if(!guards.length&&has(c,'速攻')&&q.hp<=face+d.atk)n+=110;
       if([3,7,15].includes(id)&&links(id)>=2)n+=6;
       if(id===6&&q.traps.length)n+=8;
       if(id===8&&!p.desk.length)n+=7;
       if(id===11)n+=p.hp<10?8:-3;
       if(id===10&&p.desk.length<3)n+=5;
       if(id===9&&p.hp<10)n+=6;
     }else if(id<32){
       n=5+Math.min(links(id),3)*2;
       if([18,23,27,29].includes(id))n=p.deck.length<4?-8:11;
       if([24,19].includes(id)&&p.cap<=4)n+=5;
       if(id===16&&(own(0)||own(1)))n+=8;
       if(id===17&&own(3)||id===18&&own(3)||id===20&&own(7)||id===21&&own(7))n+=9;
       if(id===31)n=p.units.length>1?20:1;
       if(id===26||id===25)n+=3;
       if(id===28&&own(29)||id===29&&own(28))n+=6;
       if(t){
         n-=8+links(t.id)*2;
         if(t.form||three(p))n-=12;
       }
     }else if(d.type==='罠'){
       n=(p.traps.length?4:8)+d.cost*.2;
       if(p.hp<=8)n+=7;
       if(id===35&&!p.units.length)n-=5;
     }else switch(id){
       case 32:case 37:n=p.deck.length>4?10:-6;break;
       case 33:n=t.left?19+t.left+t.atk/5:form(p,1)?16:5;break;
       case 36:n=val(t)*1.5+(has(t,'守護')?8:0)-(p.deck.length<3?24:0);break;
       case 40:n=p.hand.filter(x=>x.id<16).length?6:19;break;
       case 41:n=16;break;
       case 44:n=on(p,28)?4+t.atk*3:2+Math.min(2,t.atk)*4;break;
       case 45:n=on(p,29)&&p.units.length<3?19:6;break;
     }
     return n;
   };
   return a.map(o=>[o,score(o)+(rng()-.5)*(level?1.1:13)]).sort((x,y)=>y[1]-x[1])[0]?.[0];
 }
 return {valid,preset,create,practice,swap,has,options,act,decide,reason,label,on,form,three};
})();
if(typeof module!=='undefined')module.exports=Duel;
