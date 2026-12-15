'use strict';
factories.conquest=function(me){
 const clan=['魏','蜀','呉','郡'],color=['#58baff','#63d981','#ff7962','#dbba83'];
 const data=[
  ['西涼',115,77,3,7],['長安',308,83,3,9],['洛陽',492,71,0,22],['鄴城',674,92,0,13],
  ['漢中',150,220,1,14],['襄陽',348,225,3,8],['許昌',532,204,3,10],['徐州',711,228,3,8],
  ['成都',87,380,1,23],['江陵',296,378,3,9],['柴桑',500,369,2,14],['建業',679,383,2,23]];
 const cities=data.map(([name,x,y,team,n],id)=>({name,x,y,team,n,id,farm:+[2,8,11].includes(id),links:[]}));
 for(let [a,b] of [[0,1],[1,2],[2,3],[0,4],[1,4],[1,5],[2,6],[3,6],[3,7],[4,5],[4,8],[5,6],[5,9],[6,7],[6,10],[7,11],[8,9],[9,10],[10,11]]){cities[a].links.push(cities[b]);cities[b].links.push(cities[a])}
 const own=t=>cities.filter(o=>o.team===t);
 let from=cities[[2,8,11][me]],to=null,gold=23,turn=1,actions=2,log='黄色い枠が選択中の城、白い枠が他の自城。数字は兵数。',truce=-1,peace=0;
 function power(a,b){return a.n-1+(a.team===2?2:0)+2*b.links.filter(o=>o!==a&&o.team===a.team).length}
 function battle(a,b){
  let troops=a.n-1,enemy=b.team,powerDiff=power(a,b)-b.n;
  a.n=1;
  if(powerDiff>0){b.n=min(troops,powerDiff);b.team=a.team;
   if(me===a.team||enemy===me){burst(b.x,b.y,color[a.team],20);ring(b.x,b.y,86,color[a.team]);tone(330,.19,790)}
   return clan[a.team]+'が'+b.name+'を制圧！'}
  b.n=max(1,-powerDiff);return b.name+'は防衛に成功。'
 }
 function ai(t){
  const all=own(t);if(!all.length)return '';
  let targets=[];
  for(let a of all)for(let b of a.links)if(b.team!==t&&!(t===truce&&b.team===me)&&a.n>1){
   targets.push({a,b,d:power(a,b)-b.n+rand(0,.4)})}
  targets.sort((p,q)=>q.d-p.d);let f=targets[0];
  if(f?.d>=1&&f.a.n>=4)return battle(f.a,f.b);
  let base=f?.a||all[0],donor=base.links.find(b=>b.team===t&&b.n>=9);
  if(donor&&donor.links.every(b=>b.team===t)){base.n+=donor.n-1;donor.n=1}
  else base.n+=t===1?8:6;
  return ''
 }
 function next(){
  let reports=[];for(let i=0;i<3;i++)if(i!==me){let r=ai(i);if(r)reports.push(r)}
  log=(reports.join('　')||'敵軍は兵を集めている。')+'　'+log;
  if(peace&&--peace===0)truce=-1;
  turn++;actions=2;gold+=income()
 }
 function income(){return 6+(me===0?3:0)+own(me).reduce((n,a)=>n+a.farm*3,0)}
 function act(str){
  log=str;to=null;
  if(--actions===0&&own(me).length<12)next();
  if(from.team!==me)from=own(me).sort((a,b)=>b.n-a.n)[0];
  if(!from||turn>30||own(me).length===12){
   let n=own(me).length;
   finish(n===12,500*n+max(0,31-turn)*100+gold,n===12?clan[me]+'が第'+turn+'季に全土を統一。十二城に平和が戻った。':'残った城は'+n+'城。前線の徴兵と、隣からの援軍を活用しよう。');return
  }
  render()
 }
 function render(){
  hud(clan[me]+' '+own(me).length+'/12城','第'+turn+'季','金 '+gold+' (+'+income()+')','命令 '+actions);
  let a=from,b=to,items=[],msg='';
  if(!b){
   let n=me===1?14:12;
   msg=a.name+'　兵'+a.n+'　田畑 '+a.farm+'/2　'+(peace?clan[truce]+'と停戦 '+peace+'季':'隣の城を選ぶと出陣');
   items=[['徴兵+'+n+' 金9',()=>{gold-=9;a.n+=n;act(a.name+'に新兵が到着。')},true,gold<9],['開墾（金6）',()=>{gold-=6;a.farm++;act('毎季の収入が3増えた。')},false,gold<6||a.farm===2],['季を進める',()=>{actions=1;act('次の季へ。')}]]
  }else{
   const friendly=b.team===me,p=power(a,b);
   msg=a.name+'（'+a.n+'）から'+b.name+'（'+b.n+'）へ。';
   if(friendly){
    items=[['兵を送る',()=>{b.n+=a.n-1;a.n=1;from=b;act(b.name+'に移動。')},true,a.n<=1],['拠点を変更',()=>{from=b;to=null;render()}]]
   }else{
    msg+=truce===b.team?'停戦中':('戦力 '+p+' 対 '+b.n+(a.n<=1?'　徴兵が必要':p>b.n?'　勝機あり':'　不利'));
    items=[['出陣',()=>{let result=battle(a,b);if(b.team===me)from=b;act(result)},true,a.n<=1||truce===b.team]];
    if(b.team!==3)items.push(['停戦（金12）',()=>{truce=b.team;peace=3;gold-=12;act(clan[truce]+'と3季の停戦。')},false,gold<12||peace>0])
   }
   items.push(['戻る',()=>{to=null;render()}])
  }
  menu(items,msg);hint(log)
 }
 render();
 return {cities,get state(){return{from,to,gold,turn,me,actions,truce}},pointer(x,y,phase){
  if(phase!=='start')return;
  const b=cities.find(a=>abs(a.x-x)<78&&abs(a.y-y)<64);
  if(!b)return;
  tone(480,.08,565);
  if(b===from){to=null}
  else if(from.links.includes(b)){to=b;log=b.team===me?'自軍へは1兵を残して全軍を送れる。':'攻撃先に隣接する他の自城1つにつき戦力 +2。敵の兵数を超えると制圧。'}
  else if(b.team===me){from=b;to=null}
  else{log='道でつながった隣の城に出陣しよう。';to=null}
  render()
 },draw(){
  rect(0,0,800,480,grad(0,480,'#bda577','#e7ca8e','#9eae72'));
  let R=rng(87);for(let i=0;i<250;i++)rect(R()*800,R()*480,R()*14+1,3,'#77482b11');
  for(let i=0;i<25;i++){let x=R()*800,y=R()*460;poly([[x-19,y],[x,y-24],[x+19,y]],'#7f724a65');poly([[x-7,y-16],[x,y-24],[x+7,y-16]],'#f5e0b7')}
  for(let i=0;i<800;i+=5){rect(i,282+sin(i*.022)*24+i*.08,6,15,'#57a6ae');rect(i,134+cos(i*.014)*22,6,9,'#609eaa')}
  for(let a of cities)for(let b of a.links)if(a.id<b.id){let hot=a===from||b===from;line(a.x,a.y,b.x,b.y,'#654532',hot?11:7);line(a.x,a.y,b.x,b.y,hot?'#fff18d':'#f2d9ad',hot?6:3)}
  for(let a of cities){
   let {x,y,team,n}=a,d=color[team];
   rect(x-64,y-41,128,94,'#603e3499');rect(x-64,y-47,128,94,a===to?'#fffc65':a===from?'#fff369':team===me?'white':'#392a37');
   rect(x-58,y-41,116,82,'#30263a');rect(x-54,y-37,108,36,d);
   label(a.name,x,y-20,27,'#231c2b','center','');label(clan[team]+n,x,y+21,28,d);
   if(a.farm)for(let j=0;j<a.farm;j++)rect(x-45+j*19,y+38,15,7,'#fddd63');
   if(a===from||a===to)poly([[x-14,y-67],[x+14,y-67],[x,y-48]],'#fff27d',ink,3)
  }
 }}
};
'use strict';
// Original side-scrolling arcade combat. World y is lane depth, z is height above it.
const generals=[
 ['趙雲','長い間合い。連撃の最後に敵をまとめて貫く。','#40e7cd','#116d82',116,216,127,14,.19],
 ['孫尚香','跳び込みが得意。空中で攻撃すると急降下する。','#ff6861','#982238',105,259,96,13,.144],
 ['許褚','豪腕。投げた敵を巻き込み、周りに大打撃を与える。','#ffc349','#954329',158,178,98,19,.23],
 ['張遼','騎馬の達人。馬の耐久が高く、突進が強い。','#7ac3ff','#2b438a',132,204,114,16,.208],
 ['甘寧','すばやい四連撃。攻撃を当てると気力がたまりやすい。','#cf86ff','#59388e',108,245,94,12,.138]
];
const artSource=name=>{let img=document.createElement('img');img.src=name+'.webp';return img};
const landscapes=artSource('frontier'),portraits=artSource('warriors');
function portrait(i,x,y,size){
 if(!portraits.naturalWidth)return;
 let w=portraits.naturalWidth/5,h=portraits.naturalHeight/2;
 c.drawImage(portraits,w*(i%5+.04),h*(floor(i/5)+.15),w*.92,w*.92,x,y,size,size)
}
factories.sangoku=function(choice=0){
 const [name,,color,shadow,hp,pace,reach,power,rate]=generals[choice];
 const scenes=['霞の峠','夕凪の水寨','月下の城楼'],lords=['朱岳','紫燕','黒嶺'],names=['先兵','遊撃兵',...lords];
 const p={x:125,y:335,z:0,vz:0,face:1,step:0,hero:true,hp,max:hp,mp:35,inv:0,stun:0,cd:0,swing:0,seq:0,grip:null,combo:0,mount:0,vx:0,flash:0};
 let danger=[],episode=0,finisher=0,command=0,specialCD=0;
 const skills=['飛龍突','花風','大地割り','疾駆','雷返し'];
 let sx=0,stage=0,wave=0,foes=[],props=[],drops=[],flying=[],total=0,score=0,hits=0,chain=0,record=0,last=null,fade=0,revive=1,go=false,flash=0,failed=false;
 const screenX=o=>o.x-sx;
 function post(o,str,col='white'){show(str,clamp(screenX(o),65,735),o.y-138,col,26,.8)}
 function spawn(){
  go=false;last=null;
  let boss=wave===2,n=(boss?3:3+wave)+stage;
  for(let i=0;i<n;i++){
   let rear=i===2&&wave>0,rank=boss&&i===0?stage+2:((i+wave)%3===1?1:0);
   let h=rank>1?240+stage*108:34+stage*10+rank*6;
   let x=rear?sx+19:sx+(wave===0?465:559)+i*66;
   foes.push({x,y:332+(i%3-1)*71,z:0,vz:0,vx:0,hp:h,max:h,rank,boss:rank>1,step:i,face:rear?1:-1,
    speed:rank===1?141:rank>1?111:92,wait:.35+i*.235,prep:0,flash:0,stun:0,fallen:0,swing:0,drift:(i%3-1)*23,rush:0})
  }
  if(boss){show('敵将　'+lords[stage],400,144,'#ffce70',38,1.65);tone(187,.42,87);
   hint(['朱岳が身を引いたら突進の合図。上下にかわし、背後を突こう。','紫燕の足元に集まる光に注意。紫の印から離れて反撃しよう。','黒嶺は地面を伝う衝撃波を放つ。跳ぶか、馬で突進して抜けよう。'][stage])
  }
 }
 function setup(){
  sx=0;wave=0;danger=[];episode=0;finisher=0;specialCD=0;command=0;foes=[];drops=[];flying=[];p.grip=null;last=null;go=false;
  Object.assign(p,{x:128,y:334,z:0,vz:0,vx:0,stun:0,cd:0,seq:0,face:1,mount:0,ride:0,inv:1,swing:0});
  props=[[308,395,'food'],[875,315,'horse'],[1115,252,'orb'],[1540,360,'food'],[1990,266,'orb']].map(([x,y,type])=>({x,y,type}));
  spawn();show('第'+(stage+1)+'幕　'+scenes[stage],400,126,'#ffeaa4',36,1.6);
  hint('上下で敵と同じ列へ。攻撃長押しで連撃。密着して投げ。↓から左右＋攻撃で「'+skills[choice]+'」。')
 }
 function traps(dt){
  for(let o of danger){
   o.t-=dt;
   if(o.type==='pool'){
    if(o.t>0)continue;
    ring(screenX(o),o.y,87,'#f59afe',.31);burst(screenX(o),o.y,'#f19bfc',22,178);tone(170,.18,57);
    if(hypot(o.x-p.x,1.65*(o.y-p.y))<85)hitHero(16,Math.sign(p.x-o.x)||1);
   }else{
    o.x+=o.v*dt;
    if(abs(p.x-o.x)<27&&abs(p.y-o.y)<96&&p.z<30)hitHero(17,Math.sign(o.v));
   }
  }
  danger=danger.filter(o=>o.t>0&&screenX(o)>-48&&screenX(o)<848)
 }
 function warning(e){
  e.prep=e.boss?.55:.425;e.trick=0;
  if(!e.boss||!stage||episode++%2)return;
  e.trick=stage;e.dash=false;e.prep=.82;
  if(stage===1){
   for(let i=-1;i<=1;i++)danger.push({type:'pool',x:p.x+i*138,y:p.y+i*31,t:.82+abs(i)*.16});
   post(e,'霞の陣','#f4beff')
  }else post(e,'地鳴り！','#ffbc58')
 }
 function strike(e,dmg,dir,launch=0){
  if(e.hp<=0)return;
  last=e;e.hp=max(0,e.hp-dmg);e.stun=e.boss?.115:.36;e.flash=.11;
  if(!e.boss){e.prep=e.rush=0;e.wait=.48}
  if(launch>0&&!e.boss){e.vx=dir*launch;e.vz=295;e.z=max(e.z,4);e.fallen=.85;e.stun=.9}
  else e.vx=dir*(e.boss?63:108);
  hits++;chain=1.45;record=max(record,hits);
  score+=dmg*3+hits*2;p.mp=min(100,p.mp+(choice===4?6:4));
  burst(screenX(e),e.y-62-e.z,color,9,245);
  if(!e.hp){total++;score+=e.boss?1250:120;burst(screenX(e),e.y-55,'#ffcb62',18,279);if(e.boss)impact(7,.11);else if(total%7===0)drops.push({x:e.x,y:e.y,type:'food'})}
 }
 function hitHero(n,dir){
  if(p.inv>0||p.z>52||p.hp<1)return;
  p.hp=max(0,p.hp-n);p.inv=.83;p.stun=.18;p.vx=dir*213;p.flash=.19;p.mp=min(100,p.mp+10);p.seq=0;
  if(p.mount>0){p.mount--;if(!p.mount)post(p,'落馬！','#ff9e79')}
  if(p.grip){p.grip.stun=.32;p.grip=null}
  burst(screenX(p),p.y-55,'#ffc067',14);tone(128,.17,43);impact(5,.054);
  if(!p.hp){
   if(revive){revive--;p.hp=hp;p.inv=2.1;show('再起！',400,166,'#ffdf62',44,1.34);for(let e of foes)e.vx=360*Math.sign(e.x-p.x)}
   else failed=true
  }
 }
 function launchGrab(){
  let e=p.grip;if(!e)return;
  e.x=p.x+p.face*37;e.y=p.y;
  strike(e,choice===2?76:44,p.face,514);
  flying.push({x:e.x,y:e.y,v:p.face*580,t:.5,seen:new Set([e]),source:e,rank:e.rank});
  p.grip=null;p.inv=.31;p.swing=.23;p.cd=.34;p.move=3;post(e,'投げ！',color);tone(422,.19,84);impact(5,.066)
 }
 function art(dir){
  if(specialCD>0||p.grip||p.z>0||p.mount||finisher>0)return false;
  command=0;specialCD=1.85;p.face=dir;p.inv=max(p.inv,.35);p.seq=0;p.swing=.32;p.cd=.39;p.move=4;
  let length=[228,151,125,197,151][choice],depth=[46,77,90,50,70][choice];
  p.vx=[696,354,0,790,245][choice]*dir;
  for(let e of foes){
   let gap=(e.x-p.x)*dir;
   if(gap>=((choice===1||choice===4)?-length:-60)&&gap<=length&&abs(e.y-p.y)<=depth){
    strike(e,choice===2?53:34,Math.sign(e.x-p.x)||dir,357)
   }
  }
  post(p,skills[choice],color);tone(258,.16,601);impact(5,.035);
  ring(screenX(p),p.y-56,length,color,.3);return true
 }
 function action(){
  let nearby=foes.filter(e=>e.hp>0&&e.fallen<=0&&abs(p.y-e.y)<48).sort((a,b)=>abs(a.x-p.x)-abs(b.x-p.x));
  let nearest=nearby[0];
  let dir=axis();
  if(dir.y>.67)command=.34;
  if(tap('z')&&command>0&&abs(dir.x)>.61&&dir.y<.5&&art(Math.sign(dir.x)))return;
  if(tap('v')&&!p.grip&&finisher<=0){
   if(p.mp<50){hint('気力が50以上で奥義。攻撃を当てるとたまる。');return}
   p.mp-=50;p.inv=.85;flash=.48;p.cd=.44;p.swing=.37;p.move=4;ring(screenX(p),p.y-40,279,color,.42);
   finisher=.47;
   if(choice===1)p.hp=min(hp,p.hp+7);
   if(choice===3&&p.mount)p.mount=min(6,p.mount+1);
   for(let e of foes){
    let gap=(e.x-p.x)*p.face;
    if(dist(e,p)<[265,301,248,270,319][choice]||choice===0&&gap>0&&gap<512&&abs(p.y-e.y)<63){
     strike(e,[68,60,89,64,58][choice],Math.sign(e.x-p.x)||1,choice===2?475:310);
     if(choice===4)strike(e,14,p.face)
    }
   }
   danger=[];
   post(p,['蒼龍波','紅蓮舞','震地','天翔','紫電'][choice],color);tone(161,.45,812);impact(7,.074);return
  }
  if(p.grip){
   if(tap('z')||tap('c')||p.hold<0)launchGrab();
   return
  }
  if(tap('c')&&p.mount){p.ride=0;drops.push({x:p.x-p.face*88,y:p.y,type:'horse',life:p.mount,wait:.84});p.mount=0;return}
  if(tap('c')&&p.z===0){
   if(nearest&&abs(nearest.x-p.x)<96&&!nearest.boss){
    p.grip=nearest;nearest.prep=nearest.rush=0;p.hold=.74;p.inv=.45;p.face=Math.sign(nearest.x-p.x)||p.face;
    hint('左右で向きを決め、「攻撃」か「放す」で投げる。少し待つと自動で投げる。');tone(247,.1,128)
   }else hint('雑兵と同じ列に立ち、間合いを詰めてから「投げ」。敵将はつかめない。');
   return
  }
  if(tap('x')&&p.z===0&&p.ride<=0){
   if(p.mount){p.ride=.32;p.inv=.4;p.cd=.41;p.sweep=new Set();tone(261,.23,509)}
   else{p.vz=474;p.z=2;p.leap=false;tone(251,.19,610,'triangle')}
  }
  if((down('z')||tap('z'))&&p.cd<=0){
   if(nearest&&abs(nearest.x-p.x)<reach+40&&abs(axis().x)<.3)p.face=Math.sign(nearest.x-p.x)||p.face;
   let air=p.z>13,span=reach+(p.mount?58:air?19:0);
   if(air&&p.leap)return;
   if(air){p.leap=true;if(choice===1){p.vz=-267;p.vx=p.face*345}}
   p.seq=p.combo>0?(p.seq+1)%(choice===4?4:3):0;
   let heavy=p.seq===(choice===4?3:2);p.move=air?2:heavy?3:p.seq%2;
   p.swing=heavy?.24:.165;p.cd=rate+(heavy?.13:0);p.combo=.63;
   let touched=0;
   for(let o of props)if(!o.broken&&abs(o.y-p.y)<52&&abs(o.x-p.x)<span+17&&(o.x-p.x)*p.face>-45){
    o.broken=true;drops.push({...o});burst(screenX(o),o.y-25,'#ffc27b',14);touched++;
    hint(o.type==='horse'?'馬を拾うと騎乗。「跳ぶ」が突進、「投げ」が下馬に変わる。':'壊れた箱の上を歩くと、食料や気力の玉を拾える。')
   }
   for(let e of nearby){
    let gap=(e.x-p.x)*p.face;
    if(gap< -32||gap>span+9||air&&p.z>85)continue;
    touched++;strike(e,round(power*(heavy?1.67:air?1.42:1))+(p.mount?6:0),p.face,heavy||air?227:0)
   }
   if(touched){impact(heavy?5:2,heavy?.053:.02);tone(138,.1,56,'sawtooth',.044)}
   else tone(225,.075,90,'triangle')
  }
 }
 function update(dt){
  if(fade>0){fade-=dt;if(fade<=0){stage++;p.hp=min(p.hp+39,hp);setup()}return}
  flash-=dt;finisher-=dt;command-=dt;specialCD-=dt;chain-=dt;if(chain<=0)hits=0;
  for(let k of ['inv','stun','cd','swing','combo','flash','hold','ride'])p[k]=(p[k]||0)-dt;
  let a=axis(),speed=(p.mount?pace*1.32:pace)*(p.grip?.45:p.swing>0?.66:1);
  if(p.z||p.vz){p.vz-=1240*dt;p.z=max(0,p.z+dt*p.vz);if(!p.z)p.vz=0}
  if(p.stun<=0){
   if(abs(a.x)>.1&&p.ride<=0)p.face=Math.sign(a.x);
   p.x+=a.x*dt*speed;p.y+=a.y*dt*speed*.79;p.step+=dt*hypot(a.x,a.y)*13;
   action()
  }
  if(p.ride>0){
   p.x+=p.face*534*dt;
   for(let e of foes)if(!p.sweep.has(e)&&abs(p.y-e.y)<56&&abs(p.x-e.x)<110){strike(e,choice===3?66:39,p.face,284);p.sweep.add(e)}
   burst(screenX(p)-p.face*35,p.y,'#ffe6a9',2,68)
  }
  p.x=clamp(p.x+p.vx*dt,sx+32,sx+760);p.y=clamp(p.y,232,446);p.vx*=.88;
  if(p.grip){p.grip.x=p.x+p.face*45;p.grip.y=p.y}
  for(let e of foes){
   if(e.hp<=0||e===p.grip)continue;
   for(let k of ['wait','flash','swing','stun','fallen'])e[k]-=dt;
   if(e.vz||e.z){e.vz-=877*dt;e.z=max(0,e.z+dt*e.vz);if(!e.z)e.vz=0}
   e.x+=e.vx*dt;e.vx*=e.z?.974:.86;e.x=clamp(e.x,sx+28,sx+835);
   if(e.stun>0&&!e.boss)continue;
   let dx=p.x-e.x,dy=p.y-e.y,r=e.boss?134:81;
   if(e.rush>0){
    e.rush-=dt;e.x+=e.face*436*dt;
    if(abs(dx)<77&&abs(dy)<42)hitHero(16,e.face);
   }else if(e.prep>0){
    if((e.prep-=dt)<=0){
     e.wait=e.boss?.91:1.25;e.swing=.24;
     if(e.trick===2){
      for(let sign of [-1,1])danger.push({type:'wave',x:e.x,y:e.y,v:sign*344,t:2.2});
      impact(6,.044);tone(139,.27,42);
     }else if(e.trick===1){e.wait=1.17}
     else if(e.dash)e.rush=.38;
     else if(dx*e.face>-15&&abs(dx)<r+15&&abs(dy)<(e.boss?52:34))hitHero(e.boss?14:7,e.face)
    }
   }else{
    e.face=Math.sign(dx)||1;e.dash=e.boss&&abs(dx)>r&&abs(dx)<251;
    if(abs(dy)<30&&e.wait<=0&&(abs(dx)<r||e.dash))warning(e);
    else{
     if(abs(dx)>r*.63)e.x+=dt*e.speed*e.face;
     e.y+=clamp(dy+e.drift,-e.speed*.75*dt,e.speed*.75*dt);e.step+=dt*8
    }
   }
   for(let b of foes)if(e!==b&&abs(e.x-b.x)<41&&abs(e.y-b.y)<20)e.x+=Math.sign(e.x-b.x)*dt*53;
   e.y=clamp(e.y,228,446)
  }
  traps(dt);
  for(let f of flying){
   f.x=clamp(f.x+f.v*dt,sx+28,sx+762);f.t-=dt;
   if(f.source.hp>0){f.source.x=f.x;f.source.vx=0}
   for(let b of foes)if(!f.seen.has(b)&&dist(b,f)<64){strike(b,choice===2?66:36,Math.sign(f.v),244);f.seen.add(b)}
  }
  flying=flying.filter(o=>o.t>0);foes=foes.filter(e=>e.hp>0);
  for(let d of drops){
   if(d.wait>0){d.wait-=dt;continue}
   if(dist(p,d)>52||p.z>0||p.mount&&d.type==='horse')continue;
   if(d.type==='horse'){p.mount=d.life||(choice===3?6:3);post(p,'騎乗！','#ffdb79')}
   if(d.type==='food'){p.hp=min(hp,p.hp+30);post(p,'体力回復','#7bffbb')}
   if(d.type==='orb'){p.mp=min(100,p.mp+48);post(p,'気力回復','#fff18d')}
   d.got=true;tone(444,.2,930)
  }
  drops=drops.filter(d=>!d.got);
  actionLabel(1,p.mount?'突進':'跳ぶ');actionLabel(2,p.mount?'下馬':p.grip?'放す':'投げ');
  if(failed){finish(false,score,scenes[stage]+'で撤退。敵の足元が赤くなったら上下へかわし、反撃しよう。');return}
  if(!foes.length){
   danger=[];
   if(wave===2){
    if(stage===2){finish(true,score+p.hp*32+revive*1800,name+'が三つの戦場を突破。'+total+'人撃破、最大'+record+'連撃！');return}
    fade=1.44;show('突破！',400,190,'#ffdc73',57,1.4);chord()
   }else{
    if(!go)hint('右へ進もう。道中の箱を攻撃すると、馬や回復アイテムが出る。');
    go=true;sx=clamp(p.x-320,sx,680*(wave+1));
    if(sx>=680*(wave+1)){wave++;spawn()}
   }
  }
  hud('第'+(stage+1)+'幕 '+scenes[stage],total+' 撃破','気力 '+floor(p.mp),'再起 '+revive)
 }
 setup();
 function draw(){
  battleground(stage,sx);
  c.save();c.translate(-round(sx),0);
  for(let q of props)if(!q.broken){
   let {x,y}=q;ellipse(x,y,35,10,'#3118226b');rect(x-28,y-48,56,48,'#44202a');rect(x-24,y-45,48,39,'#aa5534');
   for(let a of [-1,1])line(x-20*a,y-44,x+20*a,y-7,'#e6a758',6);
   label(({horse:'馬',orb:'気',food:'糧'})[q.type],x,y-25,24,'#fff09c')
  }
  for(let d of drops){let y=d.y-20+sin(clock*7)*5;circle(d.x,y,24,'#432046','#ffe666',4);label(({horse:'馬',orb:'気',food:'♥'})[d.type],d.x,y,27,'#fff5b5')}
  for(let o of danger){
   if(o.type==='pool'){
    let t=1-min(1,o.t/.92);
    ellipse(o.x,o.y,87,53,'#ffaddf');ellipse(o.x,o.y,84,50,'#80326f');ellipse(o.x,o.y,t*85,t*51,'#ee68f19e');
    star(o.x,o.y,17,'#fff2c0',4)
   }else{
    for(let i=-3;i<=3;i++){
     let x=o.x+sin(i*2+clock*21)*6,y=o.y+i*27;
     poly([[x-23,y],[x,y-29],[x+14,y],[x,y+12]],'#ff672a','#ffdc67',3);
     star(x,y-9,10,'#fff399',4)
    }
   }
  }
  if(finisher>0){
   let t=1-finisher/.47;
   c.save();c.globalAlpha=1-t*.96;
   for(let n=0;n<9;n++){
    let a=n*TAU/9+t*PI+choice;
    let x=p.x+sin(a)*t*(choice===2?229:306),y=p.y-62+cos(a)*t*155;
    line(p.x+sin(a)*t*117,p.y-62+cos(a)*t*65,x,y,color,14);line(p.x+sin(a)*t*124,p.y-62+cos(a)*t*71,x,y,'#fffdda',4);star(x,y,14,'#fff4a7',4)
   }
   c.restore()
  }
  for(let e of [...foes,p].sort((a,b)=>a.y-b.y)){
   if(flying.some(f=>f.source===e))continue;
   if(e.prep>0){if(e.trick===2)rect(sx,e.y-91,800,182,'#ff452d50');
    else if(!e.trick){let w=e.dash?231:e.boss?130:83;ellipse(e.x+e.face*w/2,e.y,w*.65,24,'#fa3627a6')}
    label(e.trick===2?'跳べ！':'！',e.x,e.y-(e.boss?164:134),32,'#fff171')}
   drawGeneral(e,choice,color,shadow);
  }
  for(let e of flying){
   c.save();c.translate(e.x,e.y-54-sin(e.t*TAU)*55);c.rotate(e.t*TAU*2*Math.sign(e.v));drawGeneral({...e.source,x:0,y:46,z:0,fallen:0,flash:0},choice,color,shadow);c.restore()
  }
  if(flash>0){c.globalAlpha=flash*.54;rect(0,0,800,480,color);c.globalAlpha=1}
  let boss=foes.find(e=>e.boss),target=boss||last;
  function status(id,title,life,maxLife,x,shade){
   rect(x,13,294,72,'#160f23d9');rect(x+5,18,62,62,shade);portrait(id,x+8,21,56);
   label(title,x+75,36,24,'#fff7dd','left');bar(x+76,58,205,15,life/maxLife,shade)
  }
  status(choice,name+(p.mount?'　騎乗 '+p.mount:''),p.hp,hp,14,color);
  if(target)status(5+target.rank,names[target.rank],target.hp,target.max,491,'#ff8b63');
  if(hits>1)label(hits+' 連撃',39,118,32,'#fff39d','left');
  if(!p.mount&&specialCD>0)bar(89,77,204,4,1-specialCD/1.85,'#fff6a0')
  if(go)label('進め  ▶',694+sin(clock*9)*6,157,33,'#fff187');
  bar(24,459,752,10,p.mp/100,color);rect(397,455,4,18,'#fff')
 }
 return {update,draw,p,get state(){return {foes,wave,stage,go,total,props,drops,sx,hits,danger}}}
};

function battleground(stage,scroll){
 const bg=landscapes;
 if(bg.naturalWidth){let w=bg.naturalWidth,h=bg.naturalHeight/3;c.drawImage(bg,scroll/1360*w*.31,h*stage+5,w*.69,h-10,0,0,800,232)}
 else rect(0,0,800,240,'#644065');
 let col=[['#dcaa75','#b8724e','#73453e'],['#ad6b57','#734358','#422d46'],['#606582','#494766','#252539']][stage];
 rect(0,218,800,265,grad(220,260,...col));
 for(let j=0;j<8;j++){
  let y=221+j*26+j*j*1.32;rect(0,y,800,3,'#28172a64');rect(0,y+3,800,2,'#ffdca22e');
  let w=100+j*17;
  for(let i=0;i<10;i++){let x=i*w-(scroll+w*.45*(j%2))%w;rect(x,y,3,26+j*2.7,'#25132e5e');rect(x+14,y+7,36+j*2,2,'#ffe8c934')}
 }
 for(let j=0;j<12;j++){let x=j*105-scroll%105;rect(x,181,13,48,'#38243a');rect(x-3,176,19,8,'#bf8744');rect(x,195,105,8,'#493047');rect(x,195,105,2,'#c5835d')}
 for(let j=0;j<5;j++){let x=310*j-(scroll*.85)%310;rect(x,62,6,154,'#4c2e33');circle(x+2,62,6,'#ffdb82');let t=sin(clock*4+j)*6;
  poly([[x,70],[x+45,77+t],[x+78,73+t],[x+66,97+t],[x+79,114+t],[x+42,120+t],[x,113]],stage===2?'#614379':'#b22e31','#ffb04f',2);star(x+25,94,14,'#ffdc89',4)
 }
 for(let j=0;j<27;j++){let x=(j*87+clock*33)%900-50,y=(j*227+clock*57)%480;rect(x,y,5+sin(clock+j)*4,4,stage===2?'#ffbd75':'#ffeab0')}
}
function drawGeneral(e,choice,tint,dark){
 let i=e.hero?choice:e.rank+5,col=e.hero?tint:['#909abd','#ef6355','#74b674','#e7a7f6','#ffbd56'][e.rank],shade=e.hero?dark:['#3e4167','#89344c','#205b56','#692e79','#892633'][e.rank],
 k='#221934',metal='#ffdc81',skin=i===3?'#ca8a6c':'#f2ab78',n=e.boss?1.26:e.hero?1.09:.92;
 ellipse(e.x,e.y+1,e.mount?69:39*n,11*n,'#210d2769');
 c.save();c.translate(round(e.x),round(e.y-e.z));c.scale(e.face*n,n);
 if(e.fallen>0){c.translate(-21,-15);c.rotate(-1.4)}
 if(e.flash>0)c.globalAlpha=.65;
 let s=sin(e.step),b=abs(cos(e.step)),ext=e.swing>0?sin(PI*min(1,e.swing/.31)):0;
 function limb(x,y,X,Y,a,b,w,color){
  c.lineCap='round';
  for(let u of [6,0]){line(x,y,X,Y,u?k:color,w+u);line(X,Y,a,b,u?k:color,w+u)}
 }
 if(e.mount){
  for(let j=0;j<4;j++){let x=j<2?-32:32,z=j%2?-1:1;limb(x,-45,x+s*12*z,-23,x+s*21*z,-6-b*(z+1)*6,8,'#8e5042')}
  ellipse(0,-53,54,25,k);ellipse(0,-54,51,22,'#ae613b');
  poly([[20,-54],[42,-96],[61,-94],[77,-65],[63,-62],[55,-72],[50,-44]],'#b36741',k,4);
  poly([[34,-63],[23,-78],[42,-97],[52,-96]],k);rect(56,-87,6,5,k);line(71,-67,1,-81,metal,3);
  c.translate(0,-36-abs(s)*4)
 }
 if(e.z>0&&!e.mount)c.rotate(e.hero&&e.move===2?.25:.1*s);
 const dx=e.stun>0?-14:ext*12,waist=-45-4*b,head=waist-46,front=e.mount?18:21-12*s,heel=e.mount?-13:9*s-22;
 let hair=i===8||i===9?'#d2d3f0':k;
 if(e.hero||e.boss){
  poly([[dx+2,head+13],[dx-45,head+22+6*s],[dx-63,head+50+s*10],[dx-32,head+39],[dx-5,head+53]],shade,k,3);
  poly([[dx-7,head+16],[dx-40,head+25+6*s],[dx-51,head+38+s*10],[dx-24,head+31]],col);
  line(dx-43,head+27+6*s,dx-55,head+43+s*10,metal,2)
 }
 limb(-9,waist,heel+6,-28,heel,-8,13,shade);limb(9,waist,front+7,-27,front,-8,13,col);
 for(let x of [heel,front]){rect(x-9,-13,24,12,k);rect(x-6,-15,13,4,metal)}
 let w=i===2?29:21;
 poly([[-w+dx,head+17],[w+dx,head+17],[15,waist],[-15,waist]],shade,k,4);
 for(let j=0;j<3;j++){rect(dx-14,head+20+j*8,28,5,col);rect(dx-10,head+20+j*8,6,2,'#fff5bc')}
 poly([[-18,waist-6],[16,waist-6],[28,waist+17],[2,waist+11],[-26,waist+17]],shade,k,3);
 rect(-20,waist-6,39,6,metal);rect(-4,waist-9,11,11,k);rect(-2,waist-7,7,7,col);
 circle(dx,head,18,k);circle(dx+2,head,15,skin);
 if([0,1,4,6,8].includes(i)){
  circle(dx-9,head-12,11,hair);circle(dx+6,head-12,10,hair);
  if(i!==6)limb(dx-8,head-14,dx-26,head-21,dx-42,head+sin(clock*6)*7,7,hair);
  rect(dx-18,head-10,37,5,col);
 }else if(i!==2){
  rect(dx-18,head-16,33,13,shade);rect(dx-19,head-7,39,5,metal);rect(dx-4,head-23,7,20,metal);
  poly([[dx-3,head-22],[dx-13,head-31],[dx-29,head-26],[dx-10,head-24]],col,k,2)
 }
 if(i===0){poly([[dx-6,head-14],[dx-16,head-35],[dx+1,head-25],[dx+4,head-15]],'#cfffff',k,2);circle(dx-2,head-17,4,metal)}
 if(i===1){star(dx-12,head-13,8,'#ffef7b',5);line(dx-12,head-5,dx-27,head+8+s*4,'#ff86a1',3)}
 if(i===4){rect(dx-17,head-12,33,5,'#c078fa');circle(dx-8,head-10,4,metal);line(dx-10,head-10,dx-36,head-3+s*4,shade,5)}
 if(i===2){ellipse(dx-6,head-9,5,3,'#ffdaa7');circle(dx-13,head+6,4,metal,k,1)}
 rect(dx+5,head,12,4,k);rect(dx+5,head+2,4,3,'white');line(dx+4,head-4,dx+14,head-1,k,2);
 if([2,3,7,9].includes(i))poly([[dx-7,head+6],[dx+11,head+8],[dx+14,head+23],[dx+3,head+19]],hair);
 if([5,6,8].includes(i))rect(dx-8,head+6,24,9,shade);
 let hand=dx+(e.prep>0?-9:23)+ext*33,high=head+40-ext*17;
 limb(dx-17,head+24,dx-10+ext*26,head+48,hand,high,11,shade);
 circle(dx-16,head+23,13,col,k,3);rect(dx-25,head+17,19,4,metal);circle(hand,high,8,skin,k,2);
 let r=e.boss?92:e.hero?generals[i][6]-17:65,angle=e.prep>0?-1.9:e.swing>0?-.94+ext*1.42:-.55;
 c.save();c.translate(hand,high);c.rotate(angle);
 line(-35,0,r-46,0,k,9);line(-35,0,r-46,0,'#cd8041',5);
 if(i===2||i===9){
  line(r-50,0,r-15,0,k,10);line(r-53,0,r-15,0,metal,5);
  poly([[r-38,-23],[r-8,-24],[r+1,-13],[r,17],[r-9,24],[r-38,22]],shade,k,3);
  rect(r-32,-21,6,42,metal);rect(r-14,-21,6,42,metal);star(r-20,0,8,'#ffefb4',4)
 }else{
  let l=i===0?34:54;
  poly([[r-l,-8],[r-9,-7],[r+4,0],[r-24,6],[r-l,5]],'#e8f7ff',k,3);
  rect(r-l-3,-9,6,18,metal);
  if(i===0){line(r-48,0,r-34,0,metal,5);poly([[r-38,0],[r-42,18],[r-60,14]],'#e5484a')}
  if(i===1||i===4)line(r-49,-3,r-10,-4,col,3)
 }
 c.restore();
 if(e.swing>0){let length=e.move===4?140:r+13;
  arc(dx,head+36,length,-1.27,1.06,col,10);arc(dx,head+36,length+5,-1.23,1,'#fff8c9',4)}
 if(e.hero){poly([[-10,head-44],[10,head-44],[0,head-31]],'#fff393',k,2)}
 if(e.hero&&e.grip){c.save();c.scale(e.face,1);label('投',0,-159,23,'#ffed85');c.restore()}
 c.restore()
}
