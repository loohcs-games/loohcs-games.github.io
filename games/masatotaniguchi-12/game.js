'use strict';
factories.crab=function(){
 let chase=true,yaw=0,rolling=0;
 let p={x:0,y:0,vx:0,vy:0,d:.18,spin:0},time=120,items=[],shell=[],count=0,score=0,zoom=232,R=rng(359),bump=0,stuck=-1,region=0;
 const kinds=['貝殻','ヒトデ','ジュース','浮き輪','パラソル','ヤシの木','自動車','おうち','ホテル','灯台'];
 const colors=['#fff3bf','#ff7456','#78c3ec','#ffa84c','#f5505c','#439657','#ffde46','#e87a50','#ffac86','#fff8d8'];
 for(let i=0;i<10;i++){
  let d=.106*1.62**i;
  for(let j=0;j<(i<2?64:70);j++){
   let a=R()*TAU,r=d*((i===0?2.1:4.2)+R()*20);
   let q={x:cos(a)*r,y:sin(a)*r,d:d*(.93+R()*.12),i};
   if(items.every(other=>dist(q,other)>.48*(q.d+other.d)))items.push(q)
  }
 }
 function object(i,x,y,r){
  if(r<4){rect(x-r,y-r,r*2,r*2,colors[i]);return}
  c.save();c.translate(x,y);c.scale(r/12,r/12);let color=colors[i];
  if(i===0){circle(0,0,10,color,'#9a6257',1.5);for(let j=-1;j<2;j++)line(j*7,-6,0,8,'#e9b18a',2)}
  if(i===1)star(0,0,13,color);
  if(i===2){rect(-7,-10,14,20,'#2e3c65');rect(-6,-8,12,16,color);rect(-5,-4,10,7,'#fff7cd');rect(1,-13,2,6,'#ff6760')}
  if(i===3){ringLocal(0,0,9,color);for(let j=0;j<4;j++)arc(0,0,8,j*PI/2,j*PI/2+.82,'#fffce1',6)}
  if(i===4){circle(0,0,12,color);for(let j=0;j<4;j++)arc(0,0,6,j*PI/2,j*PI/2+.76,'#fff8ed',12);circle(0,0,2,'#ffe667')}
  if(i===5)sprite('tree',0,0,2.8);
  if(i===6){rect(-12,-7,24,15,ink);rect(-10,-6,20,12,color);rect(-6,-5,10,9,'#576688');rect(-4,-5,5,9,color);rect(7,-5,3,3,'#fff')}
  if(i===7)sprite('house',0,0,2.7);
  if(i>7){rect(-8,-12,16,24,'#963e48');rect(-7,-10,14,20,color);for(let j=0;j<3;j++)rect(-4,j*6-8,8,4,i===9?'#d83f55':'#41689a')}
  c.restore()
 }
 function update(dt){
  let a=axis(),brake=down('x'),v=p.d*(down('z')?5.7:3.55),t=dt*(brake?17:4.35);time-=dt;bump-=dt;
  if(tap('c')){chase=!chase;tone(320,.12,550);hint(chase?'前進は上、左右で旋回。反転ですばやく引き返せる。':'上空視点はスティックの向きにそのまま進む。')}
  if(tap('v')){yaw+=PI;p.vx*=-.5;p.vy*=-.5}
  if(chase){
   yaw+=a.x*dt*(brake?3.95:2.61);
   a={x:-a.y*sin(yaw),y:a.y*cos(yaw)}
  }
  actionLabel(2,chase?'上空':'追走');
  p.vx+=((brake?0:a.x)*v-p.vx)*t;p.vy+=((brake?0:a.y)*v-p.vy)*t;
  p.x+=p.vx*dt;p.y+=p.vy*dt;p.spin+=hypot(p.vx,p.vy)/p.d*dt*1.35;
  let turn=2*hypot(p.vx,p.vy)*dt/p.d;
  rolling+=2*(p.vx*sin(yaw)-p.vy*cos(yaw))*dt/p.d;
  if(turn>.00001){
   let ang=atan2(p.vy,p.vx),ux=cos(ang),uy=sin(ang);
   for(let v of shell){
    let along=ux*v.x+uy*v.y,delta=along*(cos(turn)-1)+v.z*sin(turn);
    v.x+=ux*delta;v.y+=uy*delta;v.z=v.z*cos(turn)-along*sin(turn)
   }
  }
  if(hypot(p.x,p.y)>199){p.x*=.98;p.y*=.98;p.vx*=-.6;p.vy*=-.6}
  zoom+=(clamp(61/p.d**.8,8,234)-zoom)*dt*3;
  let last=null;
  for(let o of items)if(!o.got){
   let d=dist(o,p),r=(p.d+o.d)*.46;
   if(d>=r)continue;
   if(o.d<=p.d){
    o.got=true;count++;score+=12*(o.i+1)**2;let angle=atan2(o.y-p.y,o.x-p.x)-p.spin;
    shell.push({i:o.i,angle,d:o.d,x:cos(p.spin+angle),y:sin(p.spin+angle),z:0});if(shell.length>65)shell.shift();
    p.d=sqrt(p.d*p.d+o.d*o.d*.225);last=o;
   }else{
    let nx=(p.x-o.x)/(d||1),ny=(p.y-o.y)/(d||1);
    p.x+=nx*(r-d);p.y+=ny*(r-d);
    let dot=p.vx*nx+p.vy*ny;
    if(dot<0){if(dot<-p.d*2){tone(89,.08,58);impact(2);if(bump<=0){stuck=o;bump=1;if(dot<-p.d*3.7&&shell.length>5){let lost=shell.pop();p.d=max(.18,sqrt(max(0,p.d*p.d-.13*lost.d*lost.d)));count--;show(kinds[lost.i]+'が外れた！',400,175,'#ffa777',25)}}}p.vx-=1.48*dot*nx;p.vy-=1.48*dot*ny}
   }
  }
  if(last){tone(384+last.i*72,.13,1100,'triangle',.12);burst(400,240,'#fff5b3',7);hint(kinds[last.i]+'を巻き込んだ！　直径10mで引っ越し完了。')}
  const zones=['砂浜','遊歩道','市街地','港'];
  let next=p.d>=4?3:p.d>=1.5?2:p.d>=.6?1:0;
  if(next>region){region=next;show(zones[region]+'に突入！',400,108,'#fff7c4',32,1.45);chord()}
  hud(p.d.toFixed(2)+'m / 10m',count+'個',zones[region],max(0,ceil(time))+'秒');
  if(time<=0||p.d>=10)finish(p.d>=10,score+max(time,0)*40,'直径'+p.d.toFixed(2)+'m。'+count+'個を巻き込んだ！ '+(p.d>=10?'港いちばんの大邸宅だ。':'小さな物が多い中心街に戻るのも手。'))
 }
 function draw(){
  if(chase){behind();return}
  let X=o=>400+(o.x-p.x)*zoom,Y=o=>240+(o.y-p.y)*zoom;
  rect(0,0,800,480,'#41bfcd');circle(X({x:0}),Y({y:0}),205*zoom,'#fbda89','#fff5be',12);
  let grid=p.d<.7?1:p.d<3?5:15;
  for(let i=-1;i<800/(grid*zoom)+2;i++){
   let x=400%(grid*zoom)+i*zoom*grid-(p.x*zoom)%(grid*zoom);
   for(let j=-1;j<480/(zoom*grid)+2;j++){
    let y=240%(grid*zoom)+j*zoom*grid-(p.y*zoom)%(grid*zoom);rect(x,y,8,4,'#dc985b77');rect(x+16,y+5,7,4,'#e09f6766')
   }
  }
  if(p.d>1){for(let j=-5;j<=5;j++){let x=(j*20-p.x)*zoom+400,y=(j*20-p.y)*zoom+240;
   for(let [w,col] of [[5,'#fff5cd'],[4.3,'#a9a4ae']]){rect(x-w*zoom/2,0,w*zoom,480,col);rect(0,y-w*zoom/2,800,w*zoom,col)}
  }}
  let target,best=Infinity;
  for(let o of items)if(!o.got){
   let r=o.d*zoom*.47,x=X(o),y=Y(o);
   if(o.d<=p.d&&o.d>p.d*.4&&dist(o,p)<best){target=o;best=dist(o,p)}
   if(x<-r||x>800+r||y<-r||y>480+r||r<1.6)continue;
   ellipse(x+2,y+r*.64,r*.88,r*.42,'#77464643');object(o.i,x,y,r);
   if(o===stuck&&bump>0&&o.d>p.d)label(o.d.toFixed(2)+'m',clamp(x,57,731),clamp(y-r-12,44,438),25,'#fff2bf')
  }
  if(target){pointTo(X(target),Y(target),'#74ffe2');ringLocal(X(target),Y(target),max(12,target.d*zoom*.56+4),'#28babc')}
  let r=zoom*p.d*.5;
  ellipse(403,247+r*.56,r*1.2,r*.67,'#713f4770');circle(400,240,r,'#b87949',ink,3);circle(400-r*.13,240-r*.24,r*.68,'#e7a85a');
  for(let o of shell){let a=o.angle+p.spin;object(o.i,400+cos(a)*r*.81,240+sin(a)*r*.81,min(.48*r,o.d*zoom*.48))}
  sprite('crab',400,240+r*.59,clamp(r*.16,5.2,7));bar(22,20,756,9,Math.log(p.d/.18)/Math.log(10/.18),'#ff7358')
 }
 function behind(){
  const ax=sin(yaw),ay=-cos(yaw),rx=cos(yaw),ry=sin(yaw);
  function project(x,y){
   let f=((x-p.x)*ax+(y-p.y)*ay)/p.d,side=((x-p.x)*rx+(y-p.y)*ry)/p.d;
   let scale=505/max(.55,f+4.9);
   return {x:400+side*scale,y:99+scale*2.63,s:scale,f}
  }
  rect(0,0,800,480,grad(0,100,'#227ecd','#91e4f4'));clouds(yaw*163,'#ffffffba');
  circle(630,42,28,'#fff6b5');mountains(119,yaw*155,'#4388a1');
  rect(0,107,800,373,grad(107,373,'#70d6e7','#2b9cb3'));
  rect(0,128,800,355,grad(128,350,region<2?'#fff3bc':'#c0e579',region<2?'#e1a15f':'#579f60'));
  const units=p.d<.6?.44:p.d<1.5?1.5:p.d<4?3.5:10;
  const n=min(15,ceil(16*p.d/units)),gx=floor(p.x/units),gy=floor(p.y/units);
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
   let x=(gx+i)*units,y=(gy+j)*units,t=project(x,y);
   if(t.f<-2.2||t.x< -320||t.x>1120)continue;
   if(region>0&&((gx+i)%4===0||(gy+j)%4===0)){
    let next=[t,project(x+units,y),project(x+units,y+units),project(x,y+units)];
    poly(next.map(a=>[a.x,a.y]),region===1?'#d49a6b':'#84859a','#edd69d',1.6)
   }
   rect(t.x,t.y,t.s*.18+1,t.s*.038+1,region===0?'#d49e68':'#fff6c8')
  }
  let visible=[],closest=null,distBest=Infinity;
  for(let o of items)if(!o.got){
   let q=project(o.x,o.y),r=q.s*.47*o.d/p.d;
   if(o.d<p.d&&o.d>p.d*.38){let d=dist(o,p);if(d<distBest){distBest=d;closest={o,q}}}
   if(q.f< -1.4||q.f>34||r<2.1||q.x+r<0||q.x-r>800||r>325)continue;
   visible.push({...q,o,r})
  }
  visible.sort((a,b)=>b.f-a.f);
  for(let {x,y,r,o,f} of visible){
   if(f<.8&&abs(x-400)<100+r)c.globalAlpha=.29;
   ellipse(x,y,r,.25*r,'#6e43364f');
   object(o.i,x,y-r*.86,r);
   if(o===stuck&&bump>0)label(o.d.toFixed(2)+'m',clamp(x,69,737),clamp(y-r*2,59,412),27,'#fffab7');
   c.globalAlpha=1
  }
  const x=400,y=319,r=53;
  ellipse(x,y+47,76,20,'#57314266');
  let blobs=shell.map(o=>{
   let f=ax*o.x+ay*o.y;
   return {x:x+(rx*o.x+ry*o.y)*r,y:y-(o.z*.92+f*.39)*r,depth:f*.92-o.z*.39,r:clamp(o.d*r*1.08/p.d,5,36),i:o.i}
  }).sort((a,b)=>b.depth-a.depth);
  for(let o of blobs)if(o.depth>0)object(o.i,o.x,o.y,o.r);
  circle(x,y,r,'#b96c43',ink,3);circle(x-7,y-10,42,'#e9ae64');
  for(let j=0;j<6;j++){let a=rolling+j*PI/3;if(cos(a)>0)ellipse(400,y-46*sin(a),37,7*cos(a),'#fff1c4')}
  for(let o of blobs)if(o.depth<=0)object(o.i,o.x,o.y,o.r);
  sprite('crab',400,390+sin(rolling*2)*3,9);
  if(closest){let o=closest.o,b=atan2(o.x-p.x,p.y-o.y)-yaw;
   c.save();c.translate(64,76);circle(0,0,37,'#112943ce','#fff',3);c.rotate(b);poly([[0,-29],[16,19],[0,10],[-16,19]],'#6ffff0');c.restore()
  }
  if(down('z'))for(let j=0;j<10;j++)line(400+(j%2?1:-1)*(152+j*24),310+sin(j*35+clock*7)*87,400+(j%2?1:-1)*(211+j*24),360+sin(j*35+clock*7)*117,'#fff7',4);
  bar(22,13,756,9,Math.log(p.d/.18)/Math.log(10/.18),'#ff7358')
 }
 hint('上で前進、左右で旋回。水色の針は集めやすい物の方向。「上空」で視点切替。');
 return{update,draw,p,items,get result(){return{count,time,chase,yaw}}}
};
