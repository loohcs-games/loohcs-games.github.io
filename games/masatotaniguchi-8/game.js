'use strict';
factories.gem=function(leader=0){
 const team=['炎獣','水精','樹神'],boosts=['赤を含む攻撃が2倍','2連鎖で被害を半減','3色消しで威力3倍'];
 let cd=[0,1,2],collected=new Set(),guard=0,fervor=0,maxTime=5,levels=[1,1,1],blessing=false;
 function skill(i){
  if(cd[i]||moving||phase!=='idle'||pickAt!==null)return;
  tone(583,.2,975);ring(302,107,169,base[i]);
  cd[i]=[5,4,5][i];
  if(i===0){cells=cells.map(n=>n===2?0:n);fervor=1;hint('樹の石を炎に変換。次の攻撃の威力が1.5倍。')}
  if(i===1){maxTime=limit=8;enemyTurn++;hint('次の操作は8秒。竜の反撃も1手遅くなる。')}
  if(i===2){hp=min(100,hp+22*levels[2]);guard=1;hint('体力を回復。次に受ける反撃は半分になる。')}
  instructions()
 }
 function promote(i){
  if(phase!=='reward')return;
  levels[i]++;phase='idle';blessing=false;cd[i]=0;instructions();hint(team[i]+'が成長！ '+names[floorNo]+'との戦い。'+boosts[leader]+'。')
 }
 const base=['#fd5157','#33baff','#43d687','#ffc93c','#fb74c2'],deep=['#8c182c','#1643a1','#147661','#c27016','#b42e79'];
 let cells=[],pickAt=null,moving=false,limit=5,turn=0,phase='idle',delay=0,combo=0,total=0,damage=0,heals=0,comboBest=0,clearing=new Set(),mark=0;
 let hp=100,energy=0,floorNo=0,dragon=104,enemyTurn=3,flash=0;
 let life=[104,192,283],names=['紫晶竜','蒼氷竜','紅蓮竜'],weak=[3,2,1],hues=['#ab75f3','#49bbe8','#ff6858'];
 const cell=(i)=>({x:50+(i%6)*100,y:250+floor(i/6)*100});
 for(let i=0;i<30;i++){
  let t;do t=floor(Math.random()*5);while(i%6>=2&&cells[i-1]===t&&cells[i-2]===t||i>=12&&cells[i-6]===t&&cells[i-12]===t);
  cells.push(t)
 }
 function groups(){
  let hits=new Set(),result=[];
  for(let i=0;i<30;i++)for(let d of [1,6])if((d===1?i%6<4:i<18)&&cells[i]===cells[i+d]&&cells[i]===cells[i+2*d]){hits.add(i);hits.add(i+d);hits.add(i+2*d)}
  for(let i of hits){
   let g=[i];hits.delete(i);
   for(let j of g)for(let k of [j-6,j+6,...(j%6?[j-1]:[]),...(j%6<5?[j+1]:[])])if(hits.has(k)&&cells[k]===cells[i]){hits.delete(k);g.push(k)}
   result.push(g)
  }
  return result
 }
 function instructions(){
  let cards=team.map((name,i)=>[name+' '+(cd[i]?cd[i]+'手':['変換','延長','回復'][i]),()=>skill(i),false,cd[i]>0]);
  menu([...cards,['竜撃 '+energy+'/6',()=>{
   if(energy!==6||moving||pickAt!==null||phase!=='idle')return;
   energy=0;damage=62;heals=0;combo=0;ring(300,97,147,'#fff07a');resolve(true)
  },true,energy<6],['石を混ぜる',()=>{
   if(moving||pickAt!==null||phase!=='idle')return;
   for(let i=29;i>0;i--){let j=floor(Math.random()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]]}moving=true;release()
  }]]);
 }
 instructions();hint(boosts[leader]+'。仲間の技は表示された手数で再使用できる。');
 function move(i){
  if(i===pickAt||i<0||i>=30||phase!=='idle')return;
  if(pickAt===null){pickAt=i;return}
  moving=true;
  while(i!==pickAt){
   let dx=i%6-pickAt%6,dy=floor(i/6)-floor(pickAt/6),next=pickAt+(abs(dx)>abs(dy)?Math.sign(dx):Math.sign(dy)*6);
   [cells[next],cells[pickAt]]=[cells[pickAt],cells[next]];pickAt=next
  }
  tone(350+cells[i]*70,.07,550,'triangle',.08)
 }
 function release(){
  pickAt=null;
  if(!moving)return;
  maxTime=limit=5;collected.clear();cd=cd.map(n=>max(0,n-1));
  moving=false;damage=heals=combo=0;turn++;check()
 }
 function check(){
  let sets=groups();
  if(!sets.length){resolve(false);return}
  clearing=new Set(sets.flat());phase='clear';delay=.31;
  for(let group of sets){
   let type=cells[group[0]],len=group.length;
   combo++;let q=cell(group[floor(len/2)]);
   collected.add(type);
   if(type===4)heals+=len*5;
   else damage+=len*(type===weak[floorNo]?8:4)*(levels[type]||1);
   energy=min(6,energy+1);
   show(combo+' 連鎖',clamp(q.x,94,504),q.y,base[type],34,.61);burst(q.x,q.y,base[type],16);tone(320+combo*78,.17,560+combo*65);
  }
 }
 function settle(){
  for(let x=0;x<6;x++){
   let list=[];for(let i=x+24;i>=0;i-=6)if(!clearing.has(i))list.push(cells[i]);
   for(let i=x+24;i>=0;i-=6)cells[i]=list.length?list.shift():floor(Math.random()*5)
  }
  clearing.clear();phase='cascade';delay=.22
 }
 function resolve(skill){
  phase='idle';let mult=1;
  if(!skill){
   if(leader===0&&collected.has(0))mult=2;
   if(leader===1&&combo>1)guard=1;
   if(leader===2&&collected.size>2)mult=3;
   if(fervor)mult*=1.5;fervor=0;
  }
  let dmg=round(damage*(1+.27*max(0,combo-1))*mult);
  total+=dmg*10+combo*55;comboBest=max(comboBest,combo);
  hp=min(100,hp+heals);dragon-=dmg;
  let report=(mult>1?'×'+mult+'！ ':'')+(skill?'竜撃！':combo+'連鎖。')+dmg+'ダメージ'+(heals?'、体力'+heals+'回復':'')+'。';
  if(dmg>0){show('−'+dmg,306,89,'#fff8bd',43,.84);flash=.18;impact(4);tone(170,.2,90)}
  if(dragon<=0){
   floorNo++;chord();
   if(floorNo===3){finish(true,total+2000+hp*10,'全3体の竜を撃破。'+turn+'手、最高'+comboBest+'連鎖で宝の封印を解いた！');return}
   hp=min(100,hp+28);dragon=life[floorNo];enemyTurn=3;phase='reward';blessing=true;menu(team.map((n,i)=>[n+' 強化',()=>promote(i),i===leader]));hint('撃破！ 仲間を1体選んで、同じ色の攻撃力を上げ、スキルを再使用できるようにしよう。');return
  }else if(!skill&&--enemyTurn===0){
   let hit=ceil((18+5*floorNo)*(guard?.5:1));guard=0;hp=max(0,hp-hit);enemyTurn=floorNo===2?2:3;
   report+='竜の反撃で体力が'+hit+'減った。';show('−'+hit,496,168,'#ff7a8e',33);
   if(!hp){finish(false,total,'第'+(floorNo+1)+'階で力尽きた。桃色の石で、反撃前に回復しよう。');return}
  }
  instructions();hint(report)
 }
 function pointer(x,y,e){
  if(phase==='reward'&&e==='start'&&y>=334&&y<=592){
   let i=round((x-110)/190);if(i>=0&&i<=2&&abs(x-(110+i*190))<85)promote(i);return
  }
  if(phase!=='idle')return;
  let i=clamp(floor(x/100),0,5)+clamp(floor((y-200)/100),0,4)*6;
  if(e==='start'&&y>=200){pickAt=mark=i}
  if(e==='move'&&pickAt!==null)move(mark=i);
  if(e==='end'&&pickAt!==null)release()
 }
 let keyboard=false;
 function key(k){
  if(phase!=='idle')return;keyboard=true;
  if(k==='z'){if(pickAt===null)pickAt=mark;else release();return}
  let i=mark+({u:-6,d:6,l:mark%6?-1:0,r:mark%6<5?1:0}[k]||0);
  if(i>=0&&i<30){mark=i;if(pickAt!==null)move(i)}
 }
 function update(dt){
  flash-=dt;
  if(moving&&(limit-=dt)<=0)release();
  if((phase==='clear'||phase==='cascade')&&(delay-=dt)<=0){if(phase==='clear')settle();else check()}
  hud('第'+min(3,floorNo+1)+'階','体力 '+hp,'あと '+enemyTurn+'手',turn+'手目')
 }
 function jewel(x,y,r,i){
  let col=base[i];circle(x,y,r,deep[i],ink,3);circle(x,y-3,r*.92,col);arc(x,y,r*.78,3.48,5.41,'#fff8',4);
  circle(x-r*.38,y-r*.46,r*.12,'#fff9ed');
  if(i===0)poly([[x,y-18],[x+15,y+4],[x,y+17],[x-15,y+4]],'#fff6c5');
  if(i===1)poly([[x,y+18],[x-17,y-11],[x+17,y-11]],'white');
  if(i===2)poly([[x-16,y+13],[x,y-17],[x+16,y+13]],'#ebffdc');
  if(i===3)star(x,y,20,'#fffee1');
  if(i===4)label('♥',x,y+3,36,'white','center','')
 }
 function draw(){
  rect(0,0,600,700,grad(0,700,'#211c50','#55316b','#150e31'));
  for(let j=0;j<30;j++)star(j*97%600,(j*29+clock*19)%178,j%5+3,'#f5ceff93',4);
  let h=hues[floorNo],y=91+sin(clock*3)*5;
  c.save();c.translate(302,y);if(flash>0)c.globalAlpha=.55;
  for(let f of [-1,1]){c.save();c.scale(f,1);let w=sin(clock*6)*9;
   poly([[40,-9],[78,-43+w],[126,-31+w],[103,-7],[111,21],[62,11],[37,37]],h,ink,5);
   poly([[66,2],[81,-32+w],[109,-25+w],[95,-7],[99,10]],'#632c80');
   poly([[19,-24],[60,-67],[53,-23],[39,-13]],'#ffce54',ink,5);c.restore()
  }
  circle(0,0,53,h,ink,5);ellipse(0,27,34,18,'#fff2ce');
  for(let f of [-1,1]){circle(f*24,-3,12,ink);circle(f*24,-3,7,'#ffdb62');circle(f*24,-3,4,ink);line(f*12,-9,f*36,-22,ink,7);circle(f*7,22,3,ink)}
  star(0,-29,14,'#fff491',4);c.restore();
  label(names[floorNo],19,45,29,'white','left');label('HP '+dragon,19,85,25,'#ffb59d','left');label('弱点',521,45,26);jewel(520,104,31,weak[floorNo]);
  bar(20,159,560,14,dragon/life[floorNo],h);bar(20,182,560,9,limit/maxTime,'#ffda65');
  label(team[leader]+'隊',19,129,22,base[leader],'left');
  if(guard)label('半減',518,138,21,'#76f2ff');
  for(let i=0;i<30;i++){
   let {x,y}=cell(i);rect(x-50,y-50,100,100,(i+floor(i/6))%2?'#30274b':'#483960');
   if(i===pickAt||keyboard&&mark===i)rect(x-46,y-46,92,92,'#ffe898');
   if(!clearing.has(i)||floor(clock*20)%2)jewel(x,y,i===pickAt?47:40,cells[i])
  }
  if(blessing){
   rect(0,200,600,500,'#120f2edd');label('仲間を強化',300,300,42,'#ffea83');
   for(let i=0;i<3;i++){let x=110+i*190;jewel(x,419,64,i);label(team[i],x,526,29,base[i]);label('Lv.'+levels[i],x,577,26)}
   label('強化したい仲間をタップ',300,650,26)
  }
 }
 return {update,draw,key,pointer,cancel:release,get cells(){return cells},groups,get state(){return{hp,dragon,turn,phase,energy,floorNo,levels,cd,guard,limit}}}
};
