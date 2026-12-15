'use strict';
factories.storm=function(){
 const W=1820,H=1040,base={x:165,y:533,hp:120},p={x:311,y:533,hp:135,mp:25,face:1,dir:0,cool:0,hit:0,dash:0,dashCD:0,cut:0,chain:0,seq:0};
 const camps=[[848,193,'北砦'],[850,826,'南砦'],[1580,524,'本丸']].map(([x,y,name],i)=>({x,y,name,i,captured:false,spawn:8}));
 let friends=[],enemies=[],cx=0,cy=280,score=0,kills=0,combo=0,best=0,heat=0,morale=35,won=0,camTime=0,command=0;
 function enemy(flag,rank,angle,d){
  let hp=rank===2?1510:rank?651:30;
  return {x:flag.x+cos(angle)*d,y:flag.y+sin(angle)*d,flag,rank,hp,max:hp,speed:rank?80:rand(60,94),wait:rand(.1,2.3),wind:0,blink:0,knock:0,raider:!rank&&Math.random()<.36}
 }
 function troop(c,qty,r=108){
  for(let i=0;i<qty;i++)enemies.push(enemy(c,0,i*2.4,r*rand(.32,1.36)))
 }
 function reinforce(o,n=6){
  for(let i=0;i<n;i++)friends.push({x:o.x+rand(-66,66),y:o.y+rand(-66,66),ally:true,hp:80,wait:rand(.1,.8)})
 }
 for(let flag of camps){troop(flag,flag.i===2?28:24);enemies.push(enemy(flag,flag.i===2?2:1,0,0))}
 for(let i=0;i<26;i++){let o=enemy(camps[i%2],0,0,0);o.x=rand(331,641);o.y=rand(295,745);enemies.push(o)}
 reinforce(base,10);
 function nearest(who,arr){let chosen=null,near=Infinity;for(let o of arr){if(o.hp<=0)continue;let d=(who.x-o.x)**2+(who.y-o.y)**2;if(d<near){near=d;chosen=o}}return chosen}
 function damage(o,n,dir,push){
  if(o.hp<=0)return;
  if(o.rank===2&&won<2)n=0;
  o.hp-=n;if(!n)return;
  o.blink=.14;if(!o.rank){o.wind=0;o.angle=dir;o.knock=push}
  if(o.hp<=0){
   kills++;morale=min(100,morale+.75);score+=o.rank?1400:80;
   if(o.rank){
    let f=o.flag;won++;f.captured=true;morale=min(100,morale+17);p.hp=min(135,p.hp+36);
    reinforce(f);impact(6,.069);chord();show(f.name+' 制圧！',400,150,'#fff489',37,1.4);
    hint(won===2?'本丸の結界が解けた。東の大鬼将を討て！':'味方が援軍に加わった。残る砦の鬼将を討て！')
   }
  }
 }
 function swing(type){
  let finisher=type===2,charge=type===1,part=p.chain>0?p.seq:0;
  let reach=finisher?330:charge?[141,183,212][part]:part===2?137:109;
  p.ult=finisher;p.rad=reach;p.strong=charge;p.spin=finisher||part===2||charge&&part===1;
  p.cool=finisher?.52:charge?.44:part===2?.3:.19;p.cut=p.duration=p.cool*.93;p.chain=.85;p.angle=p.dir;
  if(!strongDirection()&&!p.spin){let f=nearest(p,enemies);if(f)p.angle=atan2(f.y-p.y,f.x-p.x)}
  if(finisher){p.mp=0;p.hit=1.1;impact(8,.09);ring(p.x-cx,p.y-cy,355,'#ffdfa6',.48)}
  if(charge&&part===0){p.x=clamp(p.x+cos(p.angle)*76,25,W-25);p.y=clamp(p.y+sin(p.angle)*76,48,H-28)}
  tone(finisher?181:430,.2,finisher?860:68,'triangle',.16);let struck=0;
  for(let o of enemies){
   let d=dist(p,o),a=atan2(o.y-p.y,o.x-p.x);
   if(d>reach||!p.spin&&d>48&&cos(a-p.angle)<-.08||o.rank===2&&won<2)continue;
   let n=finisher?134:charge?[36,45,67][part]:[13,17,27][part];
   damage(o,n+floor(morale/20),a,charge?416:146);
   if(!finisher)p.mp=min(100,p.mp+3.8);
   struck++;combo++;best=max(best,combo);heat=1.55;
   burst(o.x-cx,o.y-cy-16,o.hp<=0?'#fff3bb':'#ffa360',7,200)
  }
  if(struck>0)impact(charge?5:2,.024);p.seq=charge||finisher?0:(part+1)%3
 }
 function strongDirection(){let a=axis();return hypot(a.x,a.y)>.15}
 function update(dt){
  for(let k of ['hit','cool','chain','dash','dashCD','cut'])p[k]-=dt;
  heat-=dt;camTime+=dt;if(heat<=0)combo=0;
  let a=axis();
  if(tap('x')&&p.dashCD<=0){p.dash=.236;p.hit=.32;p.dashCD=.78;if(strongDirection())p.dir=atan2(a.y,a.x)}
  if(p.dash>0){p.x=clamp(p.x+cos(p.dir)*576*dt,24,W-24);p.y=clamp(p.y+sin(p.dir)*576*dt,46,H-22);burst(p.x-cx,p.y-cy,'#ffb66a',2,75)}
  else walk(p,dt,245,W,H);
  if(tap('c')&&p.mp>=100)swing(2);
  else if(p.cool<=0&&(down('v')||tap('v')))swing(1);
  else if(p.cool<=0&&(down('z')||tap('z')))swing(0);
  for(let f of camps)if(!f.captured){
   if((f.spawn-=dt)<0){f.spawn=f.i===2?8:10;if(enemies.length<127)troop(f,7)}
  }
  if((command-=dt)<=0){command=6;if(friends.length<9)reinforce(base,3)}
  for(let ally of friends){
   let enemy=nearest(ally,enemies),t=enemy;
   if(!t)continue;
   if(dist(ally,t)>(dist(ally,base)>335?280:180)&&dist(ally,p)<300)t=p;
   let d=dist(ally,t);ally.wait-=dt;
   if(d>37){ally.x+=(t.x-ally.x)*dt*109/d;ally.y+=(t.y-ally.y)*dt*109/d}
   else if(t!==p&&ally.wait<=0){ally.wait=.85;damage(t,t.rank?1:7+floor(morale/15),0,39)}
  }
  for(let o of enemies){
   if(o.hp<=0)continue;
   o.wait-=dt;o.blink-=dt;
   if(o.knock>8){o.x+=cos(o.angle)*o.knock*dt;o.y+=sin(o.angle)*o.knock*dt;o.knock*=.9}
   let r=o.rank?93:38;
   let target=dist(o,p)<(o.rank?260:178)?p:nearest(o,friends);
   if(!o.rank&&(!target||dist(target,o)>128)&&dist(p,o)>229)target=o.raider||o.flag.captured?base:o.flag;
   if(o.rank&&(!target||dist(target,o)>184||dist(o,o.flag)>245))target=o.flag;
   target??=base;
   let d=dist(o,target);
   if(o.wind>0){
    if((o.wind-=dt)<=0){o.wait=o.rank?1:1.45;
     if(dist(o,p)<r&&p.hit<=0){p.hp=max(0,p.hp-(o.rank?15:6));p.hit=.62;impact(4,.045);tone(96,.13,44);morale=max(0,morale-3)}
     for(let t of friends)if(dist(t,o)<r)t.hp-=o.rank?20:10;
     if(dist(o,base)<r)base.hp=max(0,base.hp-3);
     if(dist(p,o)<356)ring(o.x-cx,o.y-cy,r,'#ff4f54',.14)
    }
   }else if(target!==o.flag&&d<r*.91&&o.wait<=0)o.wind=o.rank?.8:.57;
   else if(d>r*.7){o.x+=(target.x-o.x)*dt*o.speed/d;o.y+=(target.y-o.y)*dt*o.speed/d}
   o.x=clamp(o.x,24,W-20);o.y=clamp(o.y,60,H-26)
  }
  // Keep nearby troops separate without a quadratic scan across the entire battlefield.
  let groups=new Map();
  for(let o of enemies){let key=floor(o.x/64)+32*floor(o.y/64),list=groups.get(key)||[];
   for(let b of list){let d=dist(o,b);if(d<28&&d>.1){let n=(28-d)*.28/d,dx=(o.x-b.x)*n,dy=(o.y-b.y)*n;o.x+=dx;o.y+=dy;b.x-=dx;b.y-=dy}}
   list.push(o);groups.set(key,list)
  }
  enemies=enemies.filter(o=>o.hp>0);friends=friends.filter(o=>o.hp>0);
  cx=clamp(p.x-400,0,W-800);cy=clamp(p.y-248,0,H-480);
  let ok=won===3;let timeout=camTime>=180;
  hud('制圧 '+won+'/3',kills+' 撃破','残'+max(0,ceil(180-camTime))+'秒','本陣 '+base.hp,'士気 '+floor(morale));
  if(ok||!base.hp||!p.hp||timeout){finish(ok,score+100*best+base.hp*8,kills+'体撃破、最大'+best+'連撃。'+(ok?'大鬼将を討ち、本陣を守った！':timeout?'時間切れ。先に砦の鬼将を倒そう。':base.hp?'力尽きた。砦の鬼将を倒すと体力が回復。':'本陣が陥落。地図の左に赤い敵が来たら援護に戻ろう。'))}
 }
 function draw(){
  rect(0,0,800,480,grad(0,480,'#79585a','#ba7859','#905454'));c.save();c.translate(-round(cx),-round(cy));
  for(let f of camps){line(base.x,base.y,f.x,f.y,'#d8946360',115);line(f.x,f.y,camps[2].x,camps[2].y,'#e7a66a4f',98)}
  let r=rng(136);for(let i=0;i<700;i++)rect(r()*W,r()*H,r()*25,5,'#361b3036');
  for(let f of [base,...camps]){
   let ok=f===base||f.captured,col=ok?'#6cebff':'#ff6865';
   circle(f.x,f.y,124,ok?'#45e6ff17':'#fcc38a26',col,4);
   for(let j=0;j<8;j++){let x=f.x+j*35-134;rect(x,f.y-116,31,38,'#3b293c');rect(x+2,f.y-113,28,7,'#795052')}
   rect(f.x-4,f.y-139,9,117,ink);rect(f.x,f.y-140,74,47,col);label(f.name||'本陣',f.x+36,f.y-116,23,ink,'center','')
  }
  for(let o of enemies)if(o.wind>0){let rad=o.rank?93:38;circle(o.x,o.y,rad,'#d50b2a5b','#ff6343',3)}
  for(let o of [...enemies,...friends,p].filter(o=>abs(o.x-cx-400)<459&&abs(o.y-cy-240)<325).sort((a,b)=>a.y-b.y)){
   ellipse(o.x,o.y+10,o.rank?32:18,o.rank?14:8,'#411a3577');
   if(o===p||o.ally){
    if(o.ally||p.hit<=0||floor(clock*17)%2)sprite('human',o.x,o.y-14,o===p?4.9:3.3,o.face||1,{y:o.ally?'#85edfa':'#211935',o:'#502b42',b:o.ally?'#3e77bb':'#183651',g:'#ff8549'});
    if(o===p){for(let i=0;i<6;i++)rect(p.x-p.face*(15+7*i),p.y-8+sin(i+clock*11)*5,10,9,'#ff493d');bar(p.x-33,p.y-63,66,8,p.hp/135)}
   }else{
    sprite('mask',o.x,o.y-(o.rank?21:5)+sin(5*clock+o.x)*2,o.rank===2?9:o.rank?7:3.6,p.x>o.x?1:-1,o.blink>0?{k:'#ffce4c'}:o.rank?{w:'#ff634a',r:'#ffed7c',m:'#f99640'}:{});
    if(o.rank){bar(o.x-50,o.y-81,100,9,o.hp/o.max,'#ff6648');label(o.rank===2&&won<2?'結界':o.rank===2?'大鬼将':'砦の鬼将',o.x,o.y-102,21,'#ffedab')}
   }
  }
  if(p.cut>0){let t=1-p.cut/p.duration,a=p.spin?PI:1.64,r=p.ult?330*t:p.rad*(.74+.26*t);
   arc(p.x,p.y-7,r,p.angle-a,p.angle+a,p.strong?'#ff8758':'#ffd552',19*(1-t)+3);arc(p.x,p.y-7,r+8,p.angle-a,p.angle+a,'#fffbe2',5)}
  c.restore();
  let goals=camps.filter(f=>!f.captured&&(f.i<2||won>=2)).sort((a,b)=>dist(p,a)-dist(p,b));if(goals.length)pointTo(goals[0].x-cx,goals[0].y-cy);
  rect(594,11,194,113,'#1b142cce');
  for(let a of [...enemies,...friends,base,...camps,p])circle(600+a.x/W*180,17+a.y/H*100,a===p?6:a===base||a.name?7:2,a===p?'#fff':a.ally||a===base||a.captured?'#6df3ff':'#ff5b57');
  if(combo>1)label(combo+' 連撃',19,40,31,'#ffea56','left');
  bar(19,455,762,10,p.mp/100,'#ffdc4d');if(p.mp>=100)label('奥義 OK',673,424,25,'#ffea69')
 }
 hint('先に北と南の赤い砦を制圧。青い本陣も守ろう。斬撃の途中で「強」を押すと技が変わる。');
 return {update,draw,p,get state(){return {enemies,friends,camps,base,won,kills,morale}}}
};
