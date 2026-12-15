'use strict';
factories.isle=function(){
 const land=[],villages=[],dyes=['#ff887a','#85eafa','#fed659'];
 const find=(a,b)=>land.find(o=>o.a===a&&o.b===b);
 const around=v=>land.filter(o=>abs(o.a-v.a)<=1&&abs(o.b-v.b)<=1&&o!==v);
 const point=o=>({x:400+(o.a-o.b)*48,y:100+(o.a+o.b)*25-12*o.h});
 for(let k=0;k<=14;k++)for(let a=0;a<8;a++){
  let b=k-a;if(b<0||b>7)continue;
  let h=+['00011000','02101200','01212010','00112320','21001120','01121100','00021210','00000000'][a][b];
  land.push({a,b,h,tree:[[1,1],[2,4],[6,5],[4,0],[3,6]].some(([x,y])=>x===a&&y===b)})
 }
 for(let [i,[a,b,name]] of [[2,2,'紅'],[5,2,'青'],[4,5,'金']].entries()){
  let v=find(a,b);Object.assign(v,{id:i,h:1,village:true,name,progress:0,monument:false,tree:false});villages.push(v)
 }
 let spot=find(1,3),p={...point(spot)},held=null,hearts=0,fear=0,giant=1,rage=false,time=150,phase=0,action=0,repeat=0,queued='',feedback=0,build=0;
 const flats=v=>around(v).filter(o=>o.h===1&&!o.tree).length,woods=v=>around(v).filter(o=>o.tree).length;
 function note(s){hint(s);feedback=4}
 function message(o,txt,col){let q=point(o);show(txt,q.x,max(76,q.y-46),col,25,.9)}
 function touch(o,value){
  let q=point(o);burst(q.x,q.y,value?'#ffa6b9':'#606684',11);
  if(value){hearts++;tone(530,.13,910);message(o,'♥','#ff9eae')}
  else{fear++;tone(200,.19,65);message(o,'！','#ff8e63')}
 }
 function roll(o,n){
  if(o.village||o.h+n<0||o.h+n>2)return;
  let before=o.h;o.h+=n;
  if(!o.h&&o.tree){o.tree=false;touch(o,false)}
  if(villages.some(v=>!v.monument&&around(v).includes(o))){
   if(o.h===1&&before!==1&&!o.tree)touch(o,true);
   if(o.h!==1&&before===1)touch(o,false)
  }
 }
 function act(k){
  let o=spot;action=.22;queued='';
  if(k==='v'){rage=!rage;note(rage?'嵐の姿。地形を十字に変える。平地を壊すと住民が怖がる。':'森の姿。1マスずつ地形を整える。');tone(rage?124:533,.18,380);return}
  if(k==='c'){
   if(held&&o.h>0&&!o.tree&&!o.village){o.tree=true;held=null;touch(o,true);note('木を植え直した。村の周囲8マスに森を作ろう。')}
   else if(!held&&o.tree){held='tree';o.tree=false;tone(400,.17,590);note('木を持ち上げた。海以外の空き地へ運んで「置く」。')}
   else if(o.village)note(o.name+'の村　平地 '+flats(o)+'/4　森 '+woods(o)+'/1。整うと村人が記念塔を建てる。');
   else note(held?'陸地の空いたマスに置こう。':'木のあるマスに移動すると持ち上げられる。');
   return
  }
  let n=k==='z'?1:-1;
  for(let q of rage?[o,...around(o).filter(j=>j.a===o.a||j.b===o.b)]:[o])roll(q,n);
  let v=point(o);ring(v.x,v.y,rage?94:45,'#fff8ad');tone(210,.135,n>0?412:109);impact(rage?5:1)
 }
 function update(dt){
  time-=dt;repeat-=dt;action-=dt;feedback-=dt;
  let a=axis(),mag=hypot(a.x,a.y);
  if(mag>.28&&repeat<=0){
   let i=a.y+a.x,j=a.y-a.x;
   let next=find(clamp(spot.a+(abs(i)>.37?Math.sign(i):0),0,7),clamp(spot.b+(abs(j)>.37?Math.sign(j):0),0,7));
   if(next)spot=next;repeat=.225
  }
  if(mag<=.28)repeat=0;
  let to=point(spot),d=dist(p,to),s=min(1,dt*425/max(1,d));
  p.x+=(to.x-p.x)*s;p.y+=(to.y-p.y)*s;
  for(let k of ['z','x','c','v'])if(tap(k))queued=k;
  if(d<13&&queued&&action<=0)act(queued);
  for(let v of villages)if(!v.monument){
   let ready=woods(v)>=1&&flats(v)>=4;
   v.progress=clamp(v.progress+dt*(ready?1:-.4),0,10);
   if(v.progress>=10){build++;v.monument=true;hearts+=3;note(v.name+'の村に記念塔が完成！');message(v,'完成！',dyes[v.id]);chord()}
  }
  let now=floor((150-time)/50);
  if(now!==phase&&now<3){
   phase=now;let vulnerable=land.filter(o=>o.h===1&&!o.village&&!o.tree&&!around(o).some(q=>q.tree));
   for(let o of vulnerable.slice(-3))o.h=0;note('夜明けの高潮が来た。森に近い土地は無事だ。');impact(3)
  }
  giant+=(1+min(.67,hearts*.042+fear*.018)-giant)*dt*2;
  let on=villages.find(v=>around(v).includes(spot)||v===spot);
  if(feedback<=0)hint(on?on.name+'の村　平地 '+flats(on)+'/4、森 '+woods(on)+'/1。'+(on.monument?'記念塔が完成。':woods(on)&&flats(on)>=4?'住民が建設中。':'村の周囲8マスを整えよう。'):'島をタップして移動。村の周りに、木のない平地4マスと森1マスを作ろう。');
  actionLabel(2,held?'置く':'運ぶ');actionLabel(3,rage?'森の姿':'嵐の姿');
  hud('塔 '+build+'/3','♥ '+hearts,'恐れ '+fear,'残り '+max(0,ceil(time))+'秒');
  if(build===3||time<=0)finish(build===3,build*1500+hearts*42+max(0,time)*11,build===3?(fear>hearts?'三つの塔に嵐の伝説が刻まれた。':'三つの村は巨人をたたえる祭りを始めた。'):'完成した塔は'+build+'基。木を運び、空いた平地を増やしてみよう。')
 }
 function draw(){
  rect(0,0,800,480,grad(0,480,'#1f6b94','#4acbd0','#0d729c'));
  for(let i=0;i<101;i++)rect((i*67+clock*14)%860-28,20+i*83%450,19+sin(i+clock)*12,3,'#b9ffef6b');
  for(let o of land){
   let {x,y}=point(o),h=o.h;
   if(h)poly([[x-48,y],[x,y+25],[x+48,y],[x+48,y+h*12],[x,y+25+h*12],[x-48,y+h*12]],'#ad7651','#805536');
   poly([[x-48,y],[x,y-25],[x+48,y],[x,y+25]],h===2?'#d8bc7f':h?'#a6d969':'#229ebe86',h?'#477b57':'#baf5ff72',2);
   if(o.tree)sprite('tree',x,y-26,6);
   if(o.village){
    let col=dyes[o.id];
    sprite('house',x,y-14,5.5,1,{r:col});
    if(o.monument){rect(x-8,y-67,16,53,'#576389');star(x,y-73,19,col)}
    else{bar(x-35,y-54,70,7,o.progress/10,col);label(o.name,x,y-71,22,col)}
    for(let j=0;j<4;j++){let a=clock*.91+j*1.57;sprite('human',x+37*cos(a),y+19*sin(a)-5,1.6,1,{y:col,b:col})}
   }
  }
  let darkness=max(0,-cos((150-time)%50/50*TAU));rect(0,0,800,480,'rgba(14,22,81,'+darkness*.32+')');
  for(let v of villages){
   let x=v.id===0?18:782,y=v.id===0?47:v.id===1?403:47;
   label(v.name+(v.monument?'　完成':'　平'+flats(v)+'/4 森'+woods(v)+'/1'),x,y,22,dyes[v.id],x===18?'left':'right')
  }
  let q=point(spot);
  poly([[q.x-47,q.y],[q.x,q.y-25],[q.x+47,q.y],[q.x,q.y+25]],'#ffe53d38','#fff997',5);
  c.save();c.translate(p.x,max(66,p.y-13)+sin(clock*3)*3);c.scale(giant,giant);
  let torso=rage?'#9e4051':'#7daa9a',glow=rage?'#ffcb59':'#83fff4';
  for(let i of [-1,1]){
   rect(i*11-7,-15,14,18,ink);
   rect(i*28-8,-42+sin(clock*6)*i*5-(action>0?14:0),17,28,'#36445a');rect(i*28-6,-39+sin(clock*6)*i*5-(action>0?14:0),12,17,torso)
  }
  rect(-21,-64,42,54,'#2a3b54');rect(-18,-61,36,46,torso);rect(-15,-53,30,14,'#243e54');rect(-12,-49,9,6,glow);rect(4,-49,9,6,glow);
  star(0,-27,9,glow,4);rect(-23,-65,47,8,rage?'#e0674c':'#3c853f');sprite('tree',5,-77,3.1,1,rage?{l:'#ffe184',g:'#ff6245'}:{});
  if(held)sprite('tree',30,-52,4);
  c.restore();
  label(['海','平地','高台'][spot.h]+(spot.tree?'・森':''),21,448,24,'#fff','left')
 }
 note('タップで巨人を動かそう。各村の周囲に平地4マスと森1マス。10秒保つと塔が完成。');
 return {land,villages,p,update,draw,pointer(x,y,phase){
  if(phase!=='start')return;
  let nearest=land.slice().sort((a,b)=>dist({x,y},point(a))-dist({x,y},point(b)))[0];
  if(dist(point(nearest),{x,y})<48){spot=nearest;queued='';feedback=0;tone(436,.085,596)}
 },get state(){return {spot,held,rage,build,time,hearts,fear}}}
};
