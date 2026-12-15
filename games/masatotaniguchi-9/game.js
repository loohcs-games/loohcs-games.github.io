'use strict';
const fighters=['リン','シオン'];
const fighterColors=['#ff5e63','#b78bff'];
factories.duel=function(choice){
 let shots=[],upHeld=false,sweepTime=0,directionTime=0;
 let hero,foe,roundNo=0,wins=0,losses=0,rest=0,roundClock=45,thinking=0,chain=0,score=0;
 function newRound(){
  function man(x,i){return {x,i,dir:x===205?1:-1,hp:100,mp:12,z:0,vy:0,low:false,projectile:0,jumpSpeed:0,guard:false,attack:null,lag:0,hit:0,speed:0,walk:0,knock:0}}
  shots=[];hero=man(205,choice);foe=man(595,1-choice);roundNo++;roundClock=45;chain=0;thinking=.4;
  show('第 '+roundNo+' 戦',400,189,'#fff69b',42,1.25)
 }
 function leap(a,v){
  if(a.z>0||a.attack||a.hit>0||a.guard)return;
  a.z=1;a.vy=662;a.jumpSpeed=v;tone(270,.14,641,'triangle')
 }
 function shoot(a){
  if(a.z>0||a.hit>0||a.attack||a.projectile>0)return;
  a.guard=false;a.projectile=1.18;a.lag=.31;
  shots.push({x:a.x+a.dir*50,y:302,dir:a.dir,owner:a});
  tone(730,.22,119);ring(a.x+a.dir*57,302,47,fighterColors[a.i],.25)
 }
 function start(a,k){
  if(a.attack||a.lag>0||a.hit>0||a.guard||k===2&&a.mp<50)return;
  let lead=[.111,.296,.2][k]+a.i*.035+(a===foe?.095:0);
  a.attack={low:a.low,air:a.z>0,throwing:k===0&&a===hero&&axis().x*hero.dir>.6&&abs(hero.x-foe.x)<109&&a.z===0||a===foe&&hero.guard&&abs(hero.x-foe.x)<105&&Math.random()<.45,k,t:0,lead,end:lead+[.227,.41,.47][k],reach:[137,179,262][k]+a.i*21,hit:false};
  if(k===2){a.mp-=50;ring(a.x,268,102,fighterColors[a.i]);tone(200,.25,720)}
 }
 function step(a,b,dt){
  a.hit-=dt;a.lag-=dt;a.projectile-=dt;
  if(a.z>0){a.vy-=1580*dt;a.z=max(0,a.z+a.vy*dt);if(!a.z)a.lag=max(.04,a.lag)}
  if(!a.attack&&a.hit<=0)a.dir=Math.sign(b.x-a.x)||a.dir;
  let h=a.attack;
  a.x=clamp(a.x+dt*(a.knock+(a.z>0?a.jumpSpeed:a.hit<=0&&!h&&a.lag<=0?a.speed*(a.guard?.38:a.low?.16:1):0)),62,738);
  a.knock*=.85;a.walk+=abs(a.speed)*dt/24;
  if(!h)return;
  h.t+=dt;
  if(h.t<h.lead){if(h.k===2)a.x=clamp(a.x+dt*220*a.dir,62,738);return}
  if(h.t<h.lead+.12&&!h.hit){
   h.hit=true;let k=h.k;
   tone(260+70*k,.1,85);
   if(abs(b.x-a.x)<(h.throwing?113:h.reach)&&(!h.throwing||!b.z)&&(!h.low||b.z<28)&&
    (k===2||b.z-a.z<(k===1?94:64))&&a.z-b.z<97&&(!b.low||k!==0||h.low||h.throwing||h.air)){
    let guard=b.guard&&!b.attack&&b.hit<=0&&!h.throwing&&(!h.low||b.low)&&(!h.air||!b.low);
    let damage=h.throwing?16:guard?[0,2,5][k]:[8,15,25][k]+a.i;
    b.hp=max(0,b.hp-damage);b.mp=min(100,b.mp+damage*.77+4);a.mp=min(100,a.mp+(guard?4:[12,18,0][k]));b.knock=a.dir*(guard?150:[132,370,580][k]);
    let x=b.x-a.dir*43,y=253-b.z+(h.low?82:0);
    if(!guard&&(h.throwing||h.low&&k===1)){b.z=1;b.vy=310;b.jumpSpeed=a.dir*287;show(h.throwing?'投げ！':'足払い',a.x,187,'#fff1bb',24,.65)}
    if(guard)ring(x,y,50,'#8ff6ff',.21);
    else{
     b.hit=[.24,.34,.42][k];b.attack=null;b.guard=false;
     burst(x,y,fighterColors[a.i],17,290);impact(3+3*k,.045+k*.016);
     tone(124,.17,44,'sawtooth',.075);show('−'+damage,b.x,162,'#fff0bb',28,.55);
     if(a===hero){score+=damage*12;chain=.4;if(k===0)hint('弱攻撃が命中！ すぐ「強」で連続攻撃につなげよう。')}
    }
   }
  }
  if(h.t>=h.end)a.attack=null
 }
 function update(dt){
  if(rest>0){rest-=dt;if(rest<=0){
   if(wins===2||losses===2){finish(wins===2,score+wins*700,fighters[choice]+'　'+wins+'勝 '+losses+'敗。'+(wins===2?'ネオン街の王者になった！':'相手の拳が光ったら防御。空振りを見て踏み込もう。'));return}newRound()
  }return}
  roundClock-=dt;thinking-=dt;chain-=dt;
  let stick=axis(),close=abs(foe.x-hero.x)<110,forward=stick.x*hero.dir;
  hero.speed=stick.x*(hero.i?245:285);
  hero.low=stick.y>.55&&hero.z===0;
  hero.guard=(down('c')||forward<-.52&&!down('x')&&!down('z'))&&!hero.z&&!hero.attack&&hero.hit<=0&&hero.lag<=0;
  if((!upHeld&&stick.y<-.55)||tap('u'))leap(hero,stick.x*356);upHeld=stick.y<-.55;
  sweepTime-=dt;directionTime-=dt;
  if(hero.low)sweepTime=.27;
  if(sweepTime>0&&forward>.5&&!hero.low)directionTime=.21;
  if(tap('z')&&directionTime>0){shoot(hero);directionTime=sweepTime=0}
  else if(tap('v')){if(hero.mp>=50)start(hero,2);else shoot(hero)}
  else if(tap('x')||down('x')){
   if(chain>0&&hero.attack?.k===0&&hero.attack.hit){hero.attack=null;chain=0;hero.x+=hero.dir*24}
   start(hero,1)
  }else if(tap('z')||down('z'))start(hero,0);
  if(thinking<=0){
   let d=abs(foe.x-hero.x),a=Math.random();thinking=rand(.145,.285);
   foe.guard=false;foe.speed=0;
   if(!foe.attack&&foe.hit<=0){
    foe.low=false;
    if(!foe.z&&shots.some(s=>s.owner===hero&&abs(foe.x-s.x)<205)&&a<.68){leap(foe,foe.dir*195)}
    else if(d>248&&a<.34&&foe.projectile<=0){shoot(foe);thinking=.46}
    else if(d>175&&a>.86)leap(foe,foe.dir*254);
    else if(d>156+foe.i*15)foe.speed=foe.dir*(foe.i?162:187);
    else if(a<.17){foe.guard=true;thinking=.42}
    else if(a<.29){foe.speed=-foe.dir*157}
    else if(a<.92){foe.low=a>.72&&foe.mp<50;start(foe,foe.mp>=50&&a>.64?2:d<138&&a<.59?0:1);thinking+=.29}
   }
  }
  step(hero,foe,dt);if(foe.hp>0)step(foe,hero,dt);
  if(abs(foe.x-hero.x)<92&&max(hero.z,foe.z)<75){let x=clamp((hero.x+foe.x)/2,108,692),sign=hero.x>foe.x?-1:1;hero.x=x-sign*46;foe.x=x+sign*46}
  for(let s of shots){
   s.x+=dt*s.dir*(s.owner.i?417:390);
   let target=s.owner===hero?foe:hero;
   if(abs(s.x-target.x)<39&&target.z<96){
    s.done=true;let n=target.guard?1:9;
    target.hp=max(0,target.hp-n);target.knock=s.dir*270;
    if(!target.guard){target.hit=.22;target.attack=null;impact(3,.04)}
    s.owner.mp=min(100,s.owner.mp+(target.guard?3:10));if(s.owner===hero)score+=n*12;burst(s.x,s.y,fighterColors[s.owner.i])
   }
   for(let t of shots)if(s.owner!==t.owner&&abs(t.x-s.x)<32){t.done=s.done=true;burst(s.x,s.y,'#fffbd9')}
  }
  shots=shots.filter(s=>!s.done&&s.x>0&&s.x<800);
  actionLabel(3,hero.mp>=50?'奥義':'気弾');
  hud(wins+' 対 '+losses,'第'+roundNo+'戦',max(0,ceil(roundClock))+'秒','気力 '+floor(hero.mp));
  if(hero.hp<=0||foe.hp<=0||roundClock<=0){
   let win=hero.hp>foe.hp;if(win)wins++;else if(hero.hp!==foe.hp)losses++;
   rest=1.65;show(hero.hp===foe.hp?'引き分け':win?'一本！':'相手の一本',400,164,'#ffe278',48,1.65);chord(win)
  }
 }
 function fighter(a){
  let i=a.i,col=fighterColors[i],skin=i?'#ffe1cf':'#bd7049',dark=i?'#462b7d':'#882f52',hair=i?'#dddfff':'#35213c',h=a.attack;
  ellipse(a.x,400,77-a.z*.18,12,'#140e32ba');
  c.save();c.translate(a.x,396-a.z);c.scale(a.dir,a.low?.66:1);if(a.z>0)c.rotate(a.hit>0?-1:.13);
  let stride=sin(a.walk)*10,lean=a.hit>0?-19:a.guard?-7:0,k=h?.k,ext=h?clamp(1-abs(h.t-h.lead-.06)*7,0,1):0,prep=h&&h.t<h.lead;
  lean+=ext*19;let lift=a.guard?13:3*sin(clock*8+a.i),hy=-147+lift;
  function limb(u,v,w,width,fill){for(let off of [6,0]){c.lineCap='round';line(...u,...v,off?ink:fill,width+off);line(...v,...w,off?ink:fill,width+off)}}
  function boot(x,y){rect(x-12,y-12,36,17,ink);rect(x-8,y-11,25,10,col);rect(x-8,y-2,32,4,'white')}
  let lx=-42+stride,rx=43-stride+(k===1?ext*94:0),ry=-5-(k===1?ext*(h.low?18:126):0);

  limb([-10,-72+lift],[-34,-46],[lx,-7],25,dark);boot(lx,-6);
  if(!i){for(let j=0;j<6;j++)circle(lean-18-j*7,hy-17+j*10+sin(clock*5+j)*4,10-j*.55,hair,ink,2);rect(lean-59,hy+32,10,12,'#ffbf4e')}
  limb([lean+16,hy+33],[lean+47,hy+64],[lean+(a.guard?44:61),hy+(a.guard?-6:19)],19,skin);
  circle(lean+(a.guard?44:61),hy+(a.guard?-6:19),14,dark,ink,3);
  poly([[-19,-62+lift],[-33+lean,hy+36],[lean-12,hy+12],[lean+26,hy+22],[lean+29,hy+50],[19,-62+lift]],i?dark:'#282137',ink,5);
  poly([[lean-21,hy+20],[lean+17,hy+15],[lean+29,hy+52],[lean+12,hy+47]],col);
  rect(-26,-78+lift,51,10,col);
  limb([10,-68+lift],[38+(k===1?ext*37:0),-47-(k===1?ext*50:0)],[rx,ry],24,i?'#382558':'#362d52');boot(rx,ry);
  circle(lean,hy,26,skin,ink,4);poly([[lean-25,hy+5],[lean-32,hy-18],[lean-15,hy-32],[lean+8,hy-29],[lean+32,hy-36],[lean+26,hy-15],[lean+18,hy-9],[lean+7,hy-15],[lean-9,hy+3],[lean-13,hy+13]],hair,ink,3);
  rect(lean+10,hy-3,12,6,ink);rect(lean+12,hy,6,3,'#fff8df');rect(lean+13,hy+12,9,3,dark);
  let fx=lean+(a.guard?28:prep?-13:26)+(k===1?0:ext*66),fy=hy+(a.guard?-6:prep?40:28);
  limb([lean-18,hy+36],[lean+(k===1?0:ext*52)-9,hy+63-ext*30],[fx,fy],19,i?col:skin);
  circle(fx,fy,17,prep?'#fff283':col,ink,4);rect(fx-10,fy-9,14,5,'#ffffffa3');
  if(prep){ringLocal(fx,fy,24+5*sin(clock*34),'#fff493');star(fx+18,fy-12,12,'white',4)}
  if(a.guard)arc(6,-107,81,-1.15,1.15,'#9ff4ff',7);
  if(k===2&&ext>0){ellipse(fx+47,fy,84*ext,40*ext,col);ellipse(fx+37,fy,69*ext,25*ext,'#fffede')}
  c.restore()
 }
 function draw(){
  rect(0,0,800,480,grad(0,480,'#181338','#662365','#fb677c'));circle(403,143,65,'#ffaf84');
  town(283,19,'#483470','#f484ac');town(397,0,'#201b46','#6b70ce',18);
  for(let i=0;i<2;i++){let x=i?625:44,col=i?'#5eeaff':'#ff79b1';rect(x,130,124,64,ink);rect(x+3,133,118,58,col);rect(x+6,136,112,52,'#432057');label(i?'月光':'拳闘',x+62,160,33,col)}
  rect(0,359,800,121,grad(359,121,'#362658','#16182b'));for(let x=-700;x<1500;x+=142)line(400+(x-400)*.46,359,x,480,'#795180',2);
  for(let j=0;j<5;j++)rect(0,359+j*j*7,800,2,'#8b5d93');for(let j=0;j<59;j++)rect(j*113%800,361+j*13%115,33,4,j%3?'#6487ee40':'#f46c9c55');
  fighter(foe);fighter(hero);
  for(let s of shots){ellipse(s.x-s.dir*16,s.y,38,20,fighterColors[s.owner.i]);circle(s.x,s.y,18,'#fff8c2','#fff',4)}
  if(hero.guard)label(hero.low?'下段防御':'ガード',hero.x,181,22,'#9deaff');
  for(let i=0;i<125;i++){let x=(i*371+900-clock*57%900)%900,y=(i*173+clock*580)%500;line(x,y,x-5,y+22,'#c9eaff4a',2)}
  for(let [i,a] of [hero,foe].entries()){
   let x=i?449:24;bar(x,45,327,24,a.hp/100,fighterColors[a.i]);bar(x,77,327,11,a.mp/100,'#79edfa');rect(x+163,74,3,17,'#fff');
   label((i?'CPU  ':'1P  ')+fighters[a.i],x,22,24,'#fff','left');label(a.hp,x+326,22,24,'#fff','right')
  }
  label(ceil(roundClock),400,49,33,'#fff25e')
 }
 newRound();hint('上でジャンプ、下＋強で足払い、密着して前＋弱で投げ。後ろで防御。');
 return {update,draw,get state(){return{hero,foe,shots,wins,losses,roundNo}}}
};
