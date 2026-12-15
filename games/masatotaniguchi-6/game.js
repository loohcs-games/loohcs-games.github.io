'use strict';
factories.leaf=function(){
 const W=1460,H=920;
 const p={x:730,y:460,face:1,dir:0,dash:0,dashcd:0,cool:0,lure:0};
 const pack=[[494,455],[231,150],[430,756],[1205,394],[890,224],[876,777],[1326,155],[1321,799]].map(([x,y],i)=>({x,y,id:i,hp:i>5?2:1,dir:i,stun:0,alert:false}));
 const rocks=[[370,322],[441,591],[728,245],[1014,400],[295,700],[1167,617],[687,720],[1102,160],[142,470]].map(([x,y])=>({x,y}));
 let time=100,caught=0,camX=0,camY=0,bait=null,scan=0,scanner=0,sneak=false,net=0,signal=0;
 const nick=['ココ','ネム','ハル','トビ','カゼ','ユズ','テン','ムギ'],traps=[];
 pack.forEach(o=>Object.assign(o,{fear:0,hidden:[3,5].includes(o.id),cool:0}));
 function explain(){hint('白い扇が網の範囲。背後なら近づける。探知で草むらのポコを見つけよう。')}
 const bushes=pack.filter(a=>a.hidden).map(a=>({x:a.x,y:a.y}));
 function collide(o,r){for(let a of rocks){let d=dist(o,a)||1;if(d<r+32){o.x=a.x+(o.x-a.x)*(r+32)/d;o.y=a.y+(o.y-a.y)*(r+32)/d}}}
 explain();
 function update(dt){
  time-=dt;scan-=dt;scanner-=dt;net-=dt;signal-=dt;
  if(tap('v')&&scanner<=0){
   scan=5.5;scanner=8;tone(360,.4,930);ring(p.x-camX,p.y-camY,477,'#dceaff',.58);
   let a=pack.filter(o=>o.hp).sort((x,y)=>dist(p,x)-dist(p,y))[0];
   if(a)hint(nick[a.id]+'を探知！ '+(a.hidden?'草むらに隠れている。探知中に近づこう。':a.id>5?'金色は網を2回。':a.id===4?'足が速い。木の実で誘おう。':'視野の外から接近しよう。'))
  }
  for(let b of traps){
   b.x+=b.vx*dt;b.y+=b.vy*dt;b.t-=dt;
   if(b.t>0&&dist(b,p)<28&&p.dash<0){b.t=0;time-=2;show('−2秒',p.x-camX,p.y-camY-60,'#ff7964');impact(4)}
  }
  while(traps.length&&traps[0].t<=0)traps.shift();
  p.dashcd-=dt;p.cool-=dt;p.dash-=dt;p.lure-=dt;
  if(tap('x')&&p.dashcd<=0){p.dash=.27;p.dashcd=1.35;tone(310,.19,660)}
  if(tap('c')&&p.lure<=0){p.lure=5.5;bait={x:clamp(p.x+cos(p.dir)*77,20,W-20),y:clamp(p.y+sin(p.dir)*77,24,H-24),life:3.6};tone(710,.27,919)}
  if(bait&&(bait.life-=dt)<0)bait=null;
  sneak=down('v')&&p.dash<=0;walk(p,dt,p.dash>0?521:sneak?102:206,W,H);collide(p,18);
  camX=clamp(p.x-400,0,W-800);camY=clamp(p.y-240,0,H-480);
  if(p.dash>0)burst(p.x-camX,p.y-camY,'#fff59e',2,30);
  let catchNow=(tap('z')||down('z'))&&p.cool<=0;
  if(catchNow){p.cool=.42;net=.24;tone(283,.14,525)}
  for(let a of pack)if(a.hp){
   let d=dist(p,a),lured=bait&&dist(a,bait)<345;
   a.stun-=dt;a.cool-=dt;
   if(a.hidden){
    if((scan>0&&d<230)||lured||d<58||caught>=6){a.hidden=false;postLeaf(a,'発見！')}
    else continue
   }
   let behind=cos(atan2(p.y-a.y,p.x-a.x)-a.dir)<.38;
   let sees=!behind&&d<(sneak?109:240)||!sneak&&d<99||p.dash>0&&d<276;
   a.fear=clamp(a.fear+dt*(lured?-5:sees?3.5:-.58),0,1);
   a.alert=(!lured&&(a.fear>.81||a.alert&&a.fear>.08));
   if(!lured&&a.alert&&(a.id===5||a.id===7)&&a.cool<0&&a.stun<=0){
    a.cool=2.6;let t=atan2(p.y-a.y,p.x-a.x);
    traps.push({x:a.x,y:a.y,vx:cos(t)*211,vy:sin(t)*211,t:1.6})
   }
   if(catchNow&&d<102&&(d<36||cos(atan2(a.y-p.y,a.x-p.x)-p.dir)>.26)){
    a.hp--;a.stun=1.25;burst(a.x-camX,a.y-camY,'#c5fcff',12);
    if(!a.hp){caught++;hint(nick[a.id]+'を保護！ '+(caught>=6?'残りわずか。金色は網を二度当てよう。':'「探知」長押しで忍び足。木の実は近くのポコを引き寄せる。'));show(nick[a.id]+' 捕獲！',clamp(a.x-camX,100,700),max(56,a.y-camY-40),'#fff66d',26);tone(750,.25,1130);continue}
    else show('もう一度！',a.x-camX,a.y-camY-34)
   }
   if(a.stun>0)continue;
   let speed=lured?139:a.alert?(a.id===4?322:201+(a.id%4)*17):42;
   if(lured){a.dir=atan2(bait.y-a.y,bait.x-a.x);if(dist(a,bait)<14)speed=0}
   else if(a.alert)a.dir=atan2(a.y-p.y,a.x-p.x)+sin(clock*4+a.id)*.55;
   else a.dir+=sin(clock+a.id)*dt*.75;
   a.x+=cos(a.dir)*dt*speed;a.y+=sin(a.dir)*dt*speed;
   if(a.x<39||a.x>W-39)a.dir=PI-a.dir;
   if(a.y<39||a.y>H-39)a.dir=-a.dir;
   a.x=clamp(a.x,36,W-36);a.y=clamp(a.y,36,H-36);collide(a,18)
  }
  actionLabel(3,scanner<=0?'探知':sneak?'忍び足':ceil(scanner)+'秒');
  hud('捕獲 '+caught+'/8',max(0,ceil(time))+'秒','急走 '+(p.dashcd>0?ceil(p.dashcd):'OK'),'実 '+(p.lure>0?ceil(p.lure):'OK'));
  if(caught===8||time<=0)finish(caught===8,500*caught+max(time,0)*70,caught===8?'8匹そろって森へ。残り'+ceil(time)+'秒で任務完了！':'8匹中'+caught+'匹を保護。木の実を置くと遠くのポコも寄ってくる。')
 }
 function postLeaf(o,txt){show(txt,o.x-camX,o.y-camY-55,'#fff99e')}
 function draw(){
  let R=rng(764);
  c.save();c.translate(-round(camX),-round(camY));
  rect(0,0,W,H,'#90ce5c');
  for(let i=0;i<18;i++)circle(145*i%W,100+i*241%H,68+i%3*30,'#a5d966');
  for(let i=0;i<W;i+=13)rect(i,383+sin(i/190)*69,14,121,'#e3be77');
  for(let i=0;i<850;i++){let x=R()*W,y=R()*H;rect(x,y,6,4,i%3?'#74b254':'#bdea71');if(i%8===0)rect(x+4,y-4,5,5,i%16?'#fffca9':'#ff8695')}
  for(let j=0;j<2;j++){for(let x=2;x<W;x+=51)sprite('tree',x,j*H,7);for(let y=5;y<H;y+=61)sprite('tree',j*W,y,7)}
  for(let b of bushes)for(let i=-2;i<=2;i++){circle(b.x+i*15,b.y+sin(i)*9,27,'#307840');circle(b.x+i*15,b.y-8,22,'#569846');circle(b.x+i*14,b.y-17,11,'#8cc958')}
  for(let o of traps)if(o.t>0)circle(o.x,o.y,11,'#ff6443',ink,3);
  for(let a of rocks){ellipse(a.x+5,a.y+4,49,29,'#20795588');sprite('tree',a.x,a.y-16,10)}
  if(bait){ringLocal(bait.x,bait.y,40+12*sin(clock*6),'#fff9aa');circle(bait.x,bait.y,16,'#fc5755',ink,3);rect(bait.x-4,bait.y-23,14,9,'#137455')}
  let aa=p.dir;
  c.beginPath();c.moveTo(p.x,p.y);c.arc(p.x,p.y,102,aa-1.31,aa+1.31);c.closePath();c.fillStyle=net>0?'#9cf5ff8a':'#fffee629';c.fill();c.strokeStyle=p.cool>0?'#dbeeff66':'#fffce1ef';c.lineWidth=3;c.stroke();
  let near=null;
  for(let a of pack)if(a.hp){
   if(a.hidden&&scan<=0)continue;
   if(!a.alert&&a.stun<=0){
    c.beginPath();c.moveTo(a.x,a.y);c.arc(a.x,a.y,138,a.dir-1.17,a.dir+1.17);c.fillStyle='#fff8944f';c.fill();
   }
   ellipse(a.x,a.y+19,24,9,'#286b5388');
   sprite('bear',a.x,a.y-4-abs(sin(clock*8+a.id))*5,5,cos(a.dir)>0?1:-1,a.id>5?{o:'#ffe648',t:'#d89038',g:'#ff7e56',l:'#ffac38'}:{});
   if(a.stun>0)circle(a.x,a.y,37,'#94eaff66','white',4);
   if(a.alert&&a.stun<=0)label('!',a.x,a.y-52,30,'#ffe259');else if(scan>0)label(nick[a.id],a.x,a.y-52,23,'#fff79a');else if(a.fear>0)bar(a.x-24,a.y-48,48,6,a.fear,'#ffac3d');
   if(!near||dist(a,p)<dist(near,p))near=a
  }
  ellipse(p.x,p.y+22,21,9,'#1a674399');sprite('human',p.x,p.y-6+sin(clock*9)*2,5,p.face);let len=net>0?80:40,x=p.x+len*cos(aa),y=p.y+len*sin(aa)-11;
  line(p.x,p.y,x,y,ink,8);line(p.x,p.y,x,y,'#ffd558',4);circle(x,y,net>0?32:19,'#9bfaff84','white',4);
  if(sneak)label('忍',p.x,p.y-51,21,'#fe9');
  c.restore();
  if(near)pointTo(near.x-camX,near.y-camY);
  rect(648,12,137,90,'#18303ece');
  for(let a of [...pack,p])if(a===p||a.hp&&(scan>0||dist(a,p)<321&&!a.hidden))circle(652+a.x/W*125,17+a.y/H*80,a===p?6:4,a===p?'white':'#ffcc4d')
 }
 return {update,draw,p,pack,get caught(){return caught}}
};
