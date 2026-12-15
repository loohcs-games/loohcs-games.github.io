'use strict';
factories.fox=(start=0)=>flight(false,start);
factories.glide=()=>flight(true);
function flight(glide,start=0){
 const sectors=['風の工場','溶鉱炉','極光基地'],tech=['旋風','火球','氷柱'],tints=['#8bffb5','#ff8e5f','#77eaff'],done=[],energy=[0,0,0];
 let guardian=false,calls=0;
 const gimmicks=['水色の上昇気流で高く跳べる。','赤い予告が光ったら噴出口を離れよう。','青い床は滑る。逆方向を入れて止まろう。'];
 const vents=[660,1404,2060];
 function plume(x){return (timer+x*.1)%3.5}
 let gun=-1,choosing=false,held=null,flutter=3,slide=0,slideCD=0,slideTap=false;
 function selectSector(j){
  if(done.includes(j))return;
  level=j;choosing=false;menu([]);setup();p.hp=min(8,p.hp+4);timer=0;
 }
 function pickSector(){
  choosing=true;let available=[0,1,2].filter(i=>!done.includes(i));
  menu(available.map(i=>[sectors[i]+'　弱点 '+tech[(i+1)%3],()=>selectSector(i),gun===(i+1)%3]));
  hint('次のステージを選択。PCは左右で選び、Zで決定。')
 }
 function switchGun(){
  if(!done.length){hint('ボスを倒すと新しい弾が手に入る。最初は通常弾とため撃ちで勝負。');return}
  let list=[-1,...done.filter(i=>energy[i]>0)];
  gun=list[(list.indexOf(gun)+1)%list.length];tone(360,.12,870)
 }
 let level=start,levelWidth,ground,mobs,bullets,prizes,doors,wisps,boss,cam=0,timer=0,spawnAt=65,score=0,stars=0,magic=-1,doorCount=0,auto=false,ward=0,chargeButton=null;
 const p={x:65,y:300,vx:0,vy:0,face:1,air:2,hp:glide?5:8,hit:0,cool:0,charge:0};
 const dyes=['#ff674e','#6ce7ff','#ffc63d'],powers=['炎','氷','雷'];
 function setup(){
  ground=[];mobs=[];bullets=[];prizes=[];doors=[];wisps=[];boss=null;cam=0;spawnAt=65;
  Object.assign(p,{x:65,y:270,air:2,vx:0,vy:0,charge:0,hit:0});
  if(glide){
   levelWidth=3650;
   for(let j=0;j<3;j++){
    let x=j*1200;
    const islands=[
     [[0,360,360],[454,210,295],[780,450,365],[211,140,194],[580,158,144],[826,120,215]],
     [[0,289,371],[394,164,280],[672,210,349],[935,296,373],[175,158,171],[513,192,175],[860,122,203]],
     [[0,258,356],[355,158,323],[580,149,265],[845,383,357],[200,123,207],[497,112,131],[766,110,145]]
    ];
    for(let [a,b,h] of islands[j])ground.push({x:x+a,w:b,y:h});
    doors.push({x:x+1082,y:309,hue:j,open:false});
    wisps.push({x:x+[650,598,642][j],y:[106,136,221][j],hue:j},{x:x+254,y:147,hue:(j+2)%3});
    mobs.push({x:x+538,y:251,hp:1,t:0,kind:2},{x:x+905,y:319,hp:1,t:2,kind:2});
    if(j>0)mobs.push({x:x+370,y:204,hp:1,t:1.7,kind:2});
    for(let a=0;a<9;a++)prizes.push({x:x+124+a*107,y:265-95*sin(a*.49)-48*(a===5)})
   }
   mobs.forEach((m,i)=>m.hue=floor(m.x/1200));
   hint('上の足場の精霊に近づいて吸いこみ、最初の門に炎を放とう。')
  }else{
   levelWidth=2920;
   const lay=level===2?[[0,335,380],[427,210,290],[792,201,352],[1100,289,303],[1500,180,224],[1780,346,318],[2200,720,388],[240,170,209],[837,138,156],[1960,117,160],[2500,135,275]]:level?[[0,390,390],[516,240,332],[865,310,398],[1290,166,281],[1586,240,344],[1942,240,297],[2250,670,395],[700,160,210],[1090,160,185],[1720,144,198],[2430,125,259]]:[[0,518,387],[618,352,346],[1054,320,390],[1460,260,318],[1830,278,370],[2198,722,390],[308,150,230],[817,168,196],[1260,160,228],[1720,159,164],[2400,120,255]];
   ground=lay.map(([x,w,y])=>({x,w,y}));
   for(let [i,g] of ground.entries()){
    if(g.x>2150)continue;
    if(i>0)mobs.push({x:g.x+g.w*.65,y:g.y-34,hp:level?3:2,t:rand(.8,2.3),kind:i%2});
    for(let j=0;j<3;j++)prizes.push({x:g.x+(i===0?165:32)+j*37,y:g.y-54,heart:g.y<240&&j===1})
   }
   const life=[26,29,27][level]+done.length*5;boss={x:2748,y:270,hp:life,max:life,t:1,kind:3};mobs.push(boss);
   hint(sectors[level]+'　ボスの弱点は'+tech[(level+1)%3]+'。'+gimmicks[level]+'「連射」で自動射撃。')
  }
 }
 setup();
 function skyFinale(){
  guardian=true;levelWidth=4400;cam=3600;spawnAt=3710;
  bullets=[];wisps=[];prizes=[];mobs=[];held=null;magic=-1;
  Object.assign(p,{x:3710,y:377,face:1,vx:0,vy:0,air:2,hp:min(5,p.hp+2),hit:1.8});flutter=3;
  ground=[{x:3590,w:836,y:377},{x:3800,w:142,y:230},{x:4050,w:116,y:167}];
  boss={x:4250,y:311,hp:32,max:32,t:.12,kind:4,flash:0};
  mobs.push(boss);timer=0;chord();
  show('雲の番人　ヨルク',400,95,'#fff7bc',33,1.7);
  hint('番人が呼ぶ小さな仮面を吸おう。星にして吐けば大ダメージ！ 飲めば炎・氷・雷の力に。')
 }
 function summon(dt){
  boss.y=294+sin(timer*1.67)*49;boss.x=4235+sin(timer*1.93)*64;
  if((boss.t-=dt)<=0){
   let hue=calls++%3;boss.t=boss.hp>15?2.5:2.05;
   mobs.push({x:boss.x-66,y:330,hp:1,t:0,kind:2,hue,helper:true});
   tone(678,.16,348,'triangle',.18);
   if(calls>1){
    let a=atan2(p.y-38-boss.y,p.x-boss.x);
    for(let off of (boss.hp>15?[0]:[-.2,.2]))bullets.push({x:boss.x-51,y:boss.y,vx:cos(a+off)*165,vy:sin(a+off)*165,r:10,bad:true,col:'#cf74fc'})
   }
  }
  for(let m of mobs)if(m.helper){
   m.t+=dt;if(m.t>8)m.hp=0;
   if(m.x>p.x+129)m.x-=dt*137;
  }
  mobs=mobs.filter(o=>o.hp>0)
 }
 function hurt(fall=false){
  if(p.hp<=0||(p.hit>0||ward>0||slide>0)&&!fall)return;
  if(--p.hp<=0){finish(false,score,'星を'+stars+'個集めた。'+(glide?'滑空を使って雲を渡ろう。':'ため撃ちは敵を貫通する。高台からの攻撃も試そう。'));return}
  p.hit=1.45;impact(6,.05);tone(255,.24,64);
  if(fall){p.x=spawnAt;p.y=125;p.air=2;p.vy=p.vx=0}
  else{p.vy=-250;p.vx=-p.face*128}
 }
 function shot(vx,vy,big=0,col='#59fcff'){
  bullets.push({x:p.x+p.face*22,y:p.y-26,vx:vx*p.face,vy,r:big?15:7,dmg:big?5:1,col,hit:new Set()});tone(big?350:800,.1,big?92:372,'triangle',.095)
 }
 function tick(dt){
  if(choosing){
   let list=[0,1,2].filter(i=>!done.includes(i));
   if(tap('r'))level=list.at(-1);if(tap('l'))level=list[0];
   if(tap('z'))selectSector(list.includes(level)?level:list[0]);return
  }
  timer+=dt;slideCD-=dt;slide-=dt;p.cool-=dt;p.hit-=dt;ward-=dt;
  let move=Number(down('r'))-Number(down('l'));
  let ice=!glide&&level===2&&p.air===2&&p.x<2200;
  if(!glide&&level===0&&p.vy>=-425&&p.y>159&&p.x<2200&&[564,1414,2151].some(x=>abs(p.x-x)<63))p.vy=min(-205,p.vy);
  if(!glide&&level===1&&p.y>225&&vents.some(x=>abs(x-p.x)<31&&plume(x)>2.74))hurt();
  if(move)p.face=move;
  p.vx+=(move*(glide?238:264)-p.vx)*min(1,dt*(ice?(move*p.vx<0?7.2:3.7):15));
  if(!glide&&(tap('d')||slideTap)&&slideCD<=0){slide=.24;slideCD=.75;tone(285,.14,85)}
  slideTap=false;
  if(slide>0)p.vx=p.face*430;
  if(glide&&(tap('z')||tap('u'))&&p.air===0&&flutter>0){flutter--;p.vy=-335;burst(p.x-cam,p.y,'#fff6c4',8)}
  if((tap('z')||tap('u'))&&p.air>0){
   p.vy=glide?-452:-515;p.air--;burst(p.x-cam,p.y,'#fff1c8',6,85);tone(370,.16,670,'triangle',.12)
  }
  let floating=glide&&down('z')&&p.vy>0;
  p.vy=min(floating?72:705,p.vy+(glide?1010:1270)*dt);
  let y0=p.y;
  p.x=clamp(p.x+p.vx*dt,20,levelWidth-32);
  if(guardian){p.x=max(p.x,3625);summon(dt)}
  if(glide&&doorCount<3)p.x=min(p.x,doors[doorCount].x-51);
  if(!glide&&spawnAt>2200)p.x=max(2230,p.x);
  p.y=max(35,p.y+p.vy*dt);
  let landed=false;
  for(let g of ground)if(p.x>=g.x-9&&p.x<=g.x+g.w+9&&p.vy>=0&&y0<=g.y+.1&&p.y>=g.y){
   p.y=g.y;p.vy=0;p.air=2;flutter=3;landed=true;
   if(g.w>155&&p.x>g.x+28&&p.x<g.x+g.w-28)spawnAt=p.x
  }
  if(!landed&&p.air===2&&p.vy>83)p.air=1;
  if(p.y>530)hurt(true);
  if(p.hp<=0)return;
  cam=clamp(p.x-286,0,levelWidth-800);
  if(glide){
   if(tap('v')){
    if(held!==null){magic=held;held=null;hint(['炎を三方向に放つ。','氷を放つと3秒間無敵。','雷で近くの敵を一掃。'][magic]+(guardian?'番人を狙おう。':'次は「'+powers[doorCount]+'」の門。'));show(powers[magic]+'の力',p.x-cam,128,dyes[magic]);tone(720,.26,1210)}
    else if(magic>=0){wisps.push({x:p.x,y:p.y-43,hue:magic});magic=-1;hint('力を外した。精霊を吸ってもう一度使える。')}
    else hint('敵の方を向いて「吸う」を長押し。口に入ったら「のむ」で変身できる。')
   }
   actionLabel(3,held!==null||magic<0?'のむ':'外す');
   actionLabel(2,held!==null?'吐く':'放つ');
   if((down('x')||tap('x'))&&held===null){
    let prey=mobs.find(m=>m!==boss&&m.hp>0&&(m.x-p.x)*p.face>-12&&abs(m.x-p.x)<205&&abs(m.y-p.y+28)<84);
    if(prey){
     prey.x+=(p.x-prey.x)*dt*8;prey.y+=(p.y-27-prey.y)*dt*8;
     if(hypot(prey.x-p.x,prey.y-p.y+28)<41){held=prey.hue;prey.hp=0;score+=85;hint('「のむ」で'+powers[held]+'の力を得るか、「吐く」で敵を星にして飛ばそう。');tone(160,.16,650)}
    }
    let f=wisps.find(w=>hypot(p.x-w.x,p.y-26-w.y)<157&&w.hue!==magic);
    if(f&&!prey){magic=f.hue;tone(263,.24,920);burst(f.x-cam,f.y,dyes[magic]);show(powers[magic]+'の力',p.x-cam,135,dyes[magic]);hint(['炎は三方向に飛ぶ。','氷は3秒間、敵から身を守る。','雷は近くの敵に落ちる。'][magic]+(guardian?'番人を狙って放とう。':'次は「'+powers[doorCount]+'」の門。門のそばで「放つ」！'))}
   }
   if(tap('c')&&p.cool<=0){
    p.cool=.32;
    if(held!==null){shot(620,0,true,'#ffe252');bullets.at(-1).star=true;held=null}
    else if(magic===-1)hint(guardian?'小さな仮面を吸い込んで、番人に向けて吐こう。':'精霊の近くで「吸う」を押そう。');
    else{shot(470,0,true,dyes[magic]);ring(p.x-cam,p.y-25,132,dyes[magic]);
     if(magic===0){shot(438,-190,true,dyes[0]);shot(438,190,true,dyes[0])}
     if(magic===1)ward=3;
     if(magic===2)for(let e of mobs)if(e.hp>0&&dist(p,e)<312){
      if(e===boss)e.hp-=4;else e.hp=0;score+=120;show('雷',e.x-cam,e.y,dyes[2]);burst(e.x-cam,e.y,dyes[2],23)
     }
     let d=doors[doorCount];if(d&&abs(d.x-p.x)<148&&abs(d.y-p.y+22)<142){
      if(magic===d.hue){
       d.open=true;doorCount++;score+=900;burst(d.x-cam,d.y,dyes[magic],25);chord();magic=-1;
       if(doorCount===3){skyFinale();return}
       hint('門が開いた！ 次の門の力は「'+powers[doorCount]+'」。')
      }else hint('門の色と同じ「'+powers[doorCount]+'」の精霊を探そう。')
     }
    }
   }
  }else{
   if(tap('v'))switchGun();
   if(tap('x')){
    auto=!auto;
    chargeButton??=$('#controls .act1');
    if(chargeButton?.lastChild)chargeButton.lastChild.textContent=auto?'連射中':'連射';
    hint(auto?'自動射撃中。もう一度「連射」で停止。高台のハートで体力を回復。':'自動射撃は停止中。長押しでため撃ちも使える。')
   }
   if(down('c'))p.charge=min(1,p.charge+dt*1.3);
   else if(p.charge>0||tap('c')){shot(650,0,p.charge>.68,'#fff399');p.charge=0;p.cool=.27}
   else if(auto&&p.cool<=0){
    if(gun<0){shot(607,0);p.cool=.155}
    else{
     let t=tints[gun];for(let y of (gun===0?[-169,0,169]:[0])){
      shot(gun===2?720:464,y,true,t);let b=bullets.at(-1);b.element=gun;b.dmg=[2,6,4][gun]
     }
     p.cool=[.32,.37,.26][gun];if(--energy[gun]===0)gun=-1
    }
   }
   actionLabel(3,gun<0?'切替':tech[gun]+energy[gun]);
  }
  for(let g of prizes)if(!g.got&&hypot(g.x-p.x,g.y-p.y+29)<39){
   g.got=true;if(g.heart)p.hp=min(8,p.hp+2);else{stars++;if(!glide)for(let k of done)energy[k]=min(40,energy[k]+2);else if(stars%6===0)p.hp=min(5,p.hp+1)}
   score+=45;tone(g.heart?580:950,.12,1450,'triangle',.12);burst(g.x-cam,g.y,'#ffe680',6)
  }
  for(let m of mobs){
   if(m.hp<=0||m.x<cam-80||m.x>cam+848)continue;
   let big=m===boss;
   if(big&&!guardian){m.y=[269+sin(timer*2)*75,333-abs(sin(timer*1.4))*115,273+sin(timer*4)*64][level];m.x=[2700+sin(timer*1.5)*142,2672+sin(timer*2)*187,2600+sin(timer)*204][level];if(p.x<2200)continue}
   if(m.kind===2)m.y+=sin(timer*3+m.x)*45*dt;
   if(hypot(p.x-m.x,p.y-27-m.y)<(big?69:38))hurt();
   if(!glide&&(m.t-=dt)<0){
    let a=atan2(p.y-24-m.y,p.x-m.x);
    for(let n of big?[[0,-.42,.42],[-.61,-.28,0,.28,.61],[0]][level]:[0]){
     let v=(big?198:145)+level*25;
     bullets.push({x:m.x,y:m.y,vx:cos(a+n)*v,vy:sin(a+n)*v,r:big?11:8,bad:true,col:'#ff6357'})
    }
    m.t=big?[1.2,1.43,.6][level]:2.85
   }
  }
  for(let b of bullets){
   if(b.star&&guardian&&(boss.x-b.x)*b.vx>0){
    b.vy=clamp((boss.y-b.y)*5,-290,290);
    for(let o of bullets)if(o.bad&&dist(o,b)<46){o.gone=true;burst(b.x-cam,b.y,'#fffbc5',6)}
   }
   if(b.gone)continue;
   if(b.element===2){let target=mobs.find(o=>o.hp>0&&(o.x-b.x)*b.vx>0&&abs(o.x-b.x)<430);if(target)b.vy=clamp((target.y-b.y)*5,-315,315)}
   b.x+=b.vx*dt;b.y+=b.vy*dt;
   if(b.bad){if(hypot(p.x-b.x,p.y-26-b.y)<21+b.r){hurt();b.gone=true}}
   else for(let m of mobs)if(m.hp>0&&!b.hit.has(m)&&!(m===boss&&p.x<2200)&&dist(m,b)<(m===boss?60:24)+b.r){
    b.hit.add(m);let weak=m===boss&&b.element===(level+1)%3;m.hp-=guardian&&m===boss?(b.star?10:3):b.dmg*(weak?2:1);if(weak)show('弱点！',m.x-cam,144,'#ffed7d',23,.32);m.flash=.07;burst(m.x-cam,m.y,b.col,6);
    if(m.hp<=0){score+=m===boss?1000:120;burst(m.x-cam,m.y,'#ff934d',22);impact(3);tone(125,.24,47)}
    if(b.dmg<5){b.gone=true;break}
   }
  }
  bullets=bullets.filter(b=>!b.gone&&b.x>cam-44&&b.x<cam+844&&b.y>-40&&b.y<510);
  if(p.hp<=0)return;
  if(boss&&boss.hp<=0){
   if(guardian){finish(true,score+p.hp*120,'三つの星の門を開き、番人を退けた。雲の庭に朝が来た！ 星を'+stars+'個集めた。');return}
   done.push(level);gun=level;energy[level]=32;
   if(done.length===3){finish(true,score+125*p.hp,'三つの発電区が復旧。星'+stars+'個を届けた！');return}
   chord();pickSector();return
  }
  hud(guardian?'雲の番人':glide?'門 '+doorCount+'/3':sectors[level]+' '+done.length+'/3','体力 '+p.hp,'★ '+stars,glide?(held!==null?'口に'+powers[held]:'力 '+(powers[magic]||'なし')):score+' 点')
 }
 function draw(){
  if(choosing){
   rect(0,0,800,480,grad(0,480,'#193962','#10102b'));town(480,0,'#0d1e35','#f78d5d');
   label(tech[gun]+'を獲得！',400,78,43,tints[gun]);label('次の発電区を選ぼう',400,141,27);
   let list=[0,1,2].filter(i=>!done.includes(i));
   list.forEach((i,j)=>{let x=list.length===1?400:235+j*330;rect(x-141,198,282,203,(list.includes(level)?level:list[0])===i?'#ffdd75':tints[i]);rect(x-136,203,272,193,ink);sprite('drone',x,264,11,1,{m:tints[i]});label(sectors[i],x,334,27,tints[i]);label('弱点 '+tech[(i+1)%3],x,370,22)});
   return
  }
  rect(0,0,800,480,glide?[grad(0,480,'#729ae7','#ffc3e6','#fff1bc'),grad(0,480,'#315fa5','#79d8ef','#e6faff'),grad(0,480,'#473590','#bc76d0','#ffd26e')][min(doorCount,2)]:level===2?grad(0,480,'#163574','#59c4db','#f9feff'):level?grad(0,480,'#382974','#db5682','#ffc069'):grad(0,480,'#357bc5','#7fdcfc','#fdf6d3'));
  circle(630,98,55,'#fff3cd');clouds(cam*.24+timer*12,glide?'#fff2ffe8':'#ffffffe0');
  mountains(354,cam*.32,glide?'#d796cf':'#677ba9',164);
  if(!glide){town(418,cam*.45,level?'#583463':'#506ca1','#fff0af');town(500,cam*.7,'#333469','#f59778',19)}
  else for(let i=0;i<24;i++)star((i*171+980-cam*.31)%910,50+(i*112)%380,6+sin(timer+i)*3,'#fff5aa',4);
  c.save();c.translate(-round(cam),0);
  for(let g of ground){let {x,w,y}=g;if(x+w<cam-50||x>cam+820)continue;
   if(glide){
    rect(x+4,y+2,w-8,34,'#ce7bad');rect(x+31,y+30,w-62,19,'#ad68a4');
    for(let i=14;i<w;i+=27)circle(x+i,y+11,18,'#fff8fa');rect(x,y,w,10,'#ffffef');rect(x+16,y+29,w-32,6,'#ffa4cd')
   }else{
    rect(x,y,w,52,'#21204a');rect(x+7,y+8,w-14,39,'#464873');rect(x,y,w,9,'#a7d4cd');rect(x,y+10,w,6,'#568d9e');
    for(let i=9;i<w-27;i+=40){rect(x+i,y+21,27,19,'#222a54');rect(x+i+3,y+24,20,5,'#ffb24d')}
    if(y>265)for(let i=12;i<w-26;i+=86)rect(x+i,y+52,26,160,'#202143')
   }
  }
  if(!glide&&level===0){
   for(let x of [564,1414,2151])for(let i=0;i<7;i++){
    let y=470-(i*45+timer*129)%315;
    c.globalAlpha=clamp((y-155)/128,.06,.88);let xx=x+9*sin(timer*4+i);
    poly([[xx-26,y],[xx,y-16],[xx+26,y],[xx+23,y+7],[xx,y-5],[xx-23,y+7]],'#adffff','#488dbc',2)
   }
   c.globalAlpha=1
  }
  if(!glide&&level===1){
   for(let x of vents){
    let f=plume(x);
    rect(x-27,402,54,82,ink);rect(x-32,400,64,14,'#ed8152');
    if(f>2.74){rect(x-25,202,50,200,'#fc45279c');for(let i=0;i<10;i++){let y=393-(i*31+timer*303)%196;circle(x+sin(i+timer*5)*12,y,16,'#ff793d');circle(x,y,10,'#ffe972')}}
    else if(f>1.82){rect(x-27,186,54,214,'#fa473947');label('！',x,199,32,'#fff6ad')}
   }
  }
  if(!glide&&level===2)for(let g of ground)if(g.x<2200){rect(g.x,g.y,g.w,11,'#56dafe');for(let x=g.x+8;x<g.x+g.w-31;x+=42)line(x,g.y+8,x+15,g.y+1,'#dffaff',4)}
  for(let g of prizes)if(!g.got){if(g.heart)label('♥',g.x,g.y,33,'#ff678a');else{star(g.x,g.y+sin(timer*4+g.x)*4,17,'#a7612e');star(g.x,g.y+sin(timer*4+g.x)*4,13,'#fff155')}}
  for(let w of wisps){let y=w.y+sin(timer*4+w.x)*8;circle(w.x,y,23,dyes[w.hue],'white',4);star(w.x,y,16,'white',4);label(powers[w.hue],w.x,y-44,26,dyes[w.hue])}
  for(let d of doors)if(!d.open){let col=dyes[d.hue];rect(d.x-39,d.y-82,78,138,ink);rect(d.x-33,d.y-75,66,131,col);rect(d.x-22,d.y-60,44,116,'#553b73');star(d.x,d.y-21,28,col);label(powers[d.hue]+'の門',d.x,d.y-111,28,col)}
  for(let m of mobs)if(m.hp>0){c.globalAlpha=m.flash>0?.5:1;m.flash-=1/60;
   if(guardian&&m===boss){
    for(let f of [-1,1]){let h=sin(timer*8)*24;poly([[m.x+f*29,m.y-31],[m.x+f*109,m.y-57+h],[m.x+f*94,m.y-11+h],[m.x+f*117,m.y-5+h],[m.x+f*84,m.y+20],[m.x+f*30,m.y+18]],'#b994ff',ink,5)}
    star(m.x,m.y-56,23,'#ffd25d');circle(m.x,m.y,55,'#c379fd',ink,4)
   }
   sprite(glide?'mask':'drone',m.x,m.y,m===boss?14:5,1,m===boss?(guardian?{m:'#854cbc',v:'#ffa9fa',k:'#2b193d'}:{m:tints[level],n:'#594268'}):glide?{m:dyes[m.hue],v:dyes[m.hue],k:'#793a89'}:{});c.globalAlpha=1;
   if(m===boss)bar(m.x-75,m.y-87,150,12,m.hp/m.max,'#fb586f')
  }
  for(let b of bullets){if(b.star){star(b.x,b.y,24,'#fff39c');continue}circle(b.x,b.y,b.r+3,b.col,ink,2);circle(b.x,b.y,b.r*.65,'#fffde0')}
  if(p.hit>0&&floor(timer*12)%2===0)c.globalAlpha=.48;
  {
   let s=glide?5.2:4.6;
   if(ward>0)circle(p.x,p.y-30,48,'#a6ffff5c','#c9ffff',4);
   if(magic>=0||p.charge>.1)circle(p.x,p.y-27,34+sin(timer*15)*4,'#ffffff33',dyes[magic]||'#ffe82d',4);
   if(glide&&held===null&&down('x')){for(let i=1;i<4;i++)arc(p.x,p.y-26,20+(i*27+100-timer*145%82)%82,0,TAU,'#ffffffbd',3)}
   if(slide>0){burst(p.x-cam,p.y,'#afffff',1);circle(p.x,p.y-16,22,'#ffbd3e',ink,4)}
   else sprite(glide?'lulu':'fox',p.x,p.y-28+sin(timer*17)*min(2,abs(p.vx)/100),held!==null?6.3:s,p.face,glide&&magic>=0?{g:dyes[magic]}:{});
   if(held!==null)circle(p.x+p.face*19,p.y-25,12,dyes[held],'white',3);
   if(glide)for(let j=0;j<flutter;j++)circle(p.x-11+11*j,p.y-73,4,'#fff5a2',ink,1.5);
   if(p.charge>0)bar(p.x-36,p.y-76,72,8,p.charge,'#fff37e')
  }
  c.restore();bar(22,20,756,7,p.x/levelWidth,glide?'#fff994':'#61fff3');
  if(!glide&&p.x>2200)label('弱点 '+tech[(level+1)%3],692,56,23,'#ffea80')
 }
 return {pointer(x,y,phase){
  if(phase!=='start'||glide)return;
  if(!choosing){slideTap=true;return}
  if(y<184||y>416)return;
  let list=[0,1,2].filter(i=>!done.includes(i));
  list.forEach((i,j)=>{if(abs(x-(list.length===1?400:235+j*330))<154)selectSector(i)})
 },update:tick,draw,p,get world(){return{guardian,slide,choosing,done,gun,held,flutter,level,mobs,boss,cam,stars,doors,doorCount,magic,ground}}}
}
