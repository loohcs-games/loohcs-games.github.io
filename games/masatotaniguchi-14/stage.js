'use strict';
const PI=Math.PI,TAU=PI*2,cap=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function flower(ctx,x,y,r,angle,hue){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(r,r);ctx.fillStyle=hue;
 ctx.beginPath();ctx.moveTo(-1,0);ctx.bezierCurveTo(-.18,-.72,.68,-.72,1,-.24);
 ctx.lineTo(.68,0);ctx.lineTo(.96,.23);ctx.bezierCurveTo(.2,.83,-.6,.38,-1,0);ctx.fill();ctx.restore();
}
function decorations(){
 const el=$('#petals'),c=el.getContext('2d');
 const leaves=Array.from({length:31},(_,n)=>({x:Math.random(),y:Math.random(),p:Math.random()*23,s:6+Math.random()*15,r:n%4===0?7:Math.random()*2.4+.6}));
 let prev=0;
 function drift(t){
  requestAnimationFrame(drift);
  if(t-prev<41)return;
  const d=Math.min(80,t-prev)/1000;prev=t;
  if(options.reduced||mode==='game'||document.hidden)return;
  const w=el.clientWidth,h=el.clientHeight;
  if(w!==el.width||h!==el.height){el.width=w;el.height=h}
  c.clearRect(0,0,w,h);
  const color=({fox:'#cc98ff',sakura:'#ffb5b8',lion:'#fb4a23',tide:'#9feaff'})[$house.dataset.art];
  for(const a of leaves){
   a.y+=d*a.s/h;a.x-=a.s*.9*d/w;if(a.y>1.03)a.y=-.03;if(a.x<-.05)a.x=1.05;
   const p=t*.001+a.p,x=a.x*w+Math.sin(p*.73)*17,y=a.y*h+Math.cos(p*1.4)*5;
   c.globalAlpha=.47+.26*Math.sin(p*1.5);
   if(a.r>5)flower(c,x,y,a.r,p*.94,color);
   else {c.fillStyle='#ffdc8c';c.beginPath();c.arc(x,y,a.r*.64,0,TAU);c.fill()}
  }
 }
 requestAnimationFrame(drift);
}
function circle(c,x,y,r,fill,stroke,size=1){
 c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=size;c.stroke()}
}
function line(c,x,y,x2,y2,color,width=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function polygon(c,points,fill,stroke,w=1){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function grad(c,y,y2,colors){
 const g=c.createLinearGradient(0,y,0,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
}
function badge(l){
 const el=document.createElement('canvas');el.height=el.width=224;
 const c=el.getContext('2d');c.translate(112,112);c.scale(2,2);
 const g=grad(c,-46,42,l===0?['#ffb061','#ff462c','#c62216']:l===1?['#7ffaff','#02a4c7','#035390']:['#fff3ae','#ffc03e','#cf7424']);
 const base=['#611009','#002952','#682304'][l],edge=l===2?'#fffdd4':'#fff1c6';
 if(l===1){
  const p=r=>[[0,-r],[r,0],[0,r],[-r,0]];
  c.lineJoin='round';polygon(c,p(49),base,base,6);polygon(c,p(46),g,edge,4);polygon(c,p(39),null,base,1.7);
  c.lineCap='round';
  for(const f of [1,-1]){
   line(c,-11,-16*f,11,16*f,'#00375a',10);line(c,-11,-16*f,11,16*f,'#fff7d7',7);
  }
 }else{
  circle(c,0,0,46,base,base,3);circle(c,0,0,42,g,edge,3.6);circle(c,0,0,36,null,base,1.5);
  if(l===0){
   for(let i=0;i<3;i++){
    c.fillStyle='#fffbe3';c.beginPath();c.moveTo(0,-26);
    c.bezierCurveTo(25,-26,26,1,9,-1);c.bezierCurveTo(-1,-3,1,-15,9,-16);c.quadraticCurveTo(6,-23,0,-26);c.fill();c.rotate(TAU/3)
   }
   for(let i=0;i<12;i++){circle(c,0,31,1.7,edge);c.rotate(TAU/12)}
  }else{
   for(let i=0;i<9;i++){
    const a=-.96+i*.2133,b=a+.218;
    polygon(c,[[0,18],[34*Math.sin(a),18-34*Math.cos(a)],[34*Math.sin(b),18-34*Math.cos(b)]],i%2?'#fff4b8':'#a91c0d','#682404',.75);
   }
   circle(c,0,18,3.5,base)
  }
 }
 return el;
}
class Stage{
 constructor(i,d,buffer){
   this.i=i;this.d=d;this.buffer=buffer;
   this.chart=new R.Run(i,d,(...a)=>this.judge(...a));
   this.data=Pieces[i];this.notes=this.chart.notes;
   this.canvas=$('#track');this.c=this.canvas.getContext('2d');
   this.sprites=[0,1,2].map(badge);this.keys=new Map();this.pulses=[];this.stars=[];
   this.paused=false;this.request=0;this.section=-1;
   this.bottom=$('#judgement');this.prompt=$('#prompt');this.callout=$('#banner');
   this.go=$('#go');this.go.innerHTML='';this.callout.hidden=true;this.bottom.innerHTML='';this.prompt.textContent='';
   $('#playtop').innerHTML=`<div class="trackTitle">${sym('mon')}<div><small id="actName">${R.acts[i]}　${i===5?'':R.levels[d]}</small><b>${R.titles[i]}</b></div></div>
     <div class="liveCombo"><b id="runCombo">0</b><small>コンボ</small></div>
     <div class="liveScore"><small>得点</small><b id="runScore">0</b></div>
     ${ico('pause','pause','一時停止')}<div class="meter"><i></i></div>`;
   this.rack=$('#fanRack');
   this.rack.innerHTML=this.chart.mies.map((n,i)=>'<span title="見得 '+(i+1)+'">'+sym('fan')+'</span>').join('');
   this.combo=$('#runCombo');this.score=$('#runScore');this.meter=$('.meter i');
   this.loop=this.loop.bind(this);this.resize();
   if(i===4)faces.slice(0,4).forEach(face=>{const im=new Image();im.src=''+face+'.webp'});
 }
 start(){
   const q=60/this.data.cues[0][2];
   this.startFrom(-5,4,q);
 }
 startFrom(cursor,count,interval){
   this.interval=interval;this.starting=cursor<0;
   this.cursor=Math.max(0,cursor);this.paused=false;
   this.previewMin=cursor<0?-8:cursor;
   sound.start(this.buffer,this.cursor,count*interval+.10,count,interval);
   this.loop();
 }
 destroy(){cancelAnimationFrame(this.request);this.paused=true;this.keys.clear();this.callout.hidden=true}
 pause(){
   this.paused=true;cancelAnimationFrame(this.request);
   this.frozen=Math.max(this.previewMin,sound.pos());
   this.keys.clear();sound.cut();
 }
 resume(){
   const pos=this.frozen<0?-1:this.frozen;
   if(pos<0)this.start();else this.startFrom(pos,3,.54);
 }
 resize(){
   const a=this.canvas,dpr=Math.min(window.devicePixelRatio||1,2);
   const w=this.w=a.clientWidth,h=this.h=a.clientHeight;
   if(!w||!h)return;
   a.width=Math.round(w*dpr);a.height=Math.round(h*dpr);this.c.setTransform(dpr,0,0,dpr,0,0);
   const narrow=this.narrow=w<h*1.06,brief=h<520;
   const hud=$('#playtop').getBoundingClientRect().bottom;
   this.width=narrow?Math.min(w*.967,570):Math.min(w*.49,h*1.05,730);
   this.cx=narrow?w*.5:Math.max(w*.276,this.width*.5+14);
   this.top=narrow?Math.max(hud+8,Math.min(h*.329,hud+w*.56)):hud+8;
   this.hit=h-(brief?h*.17:cap(h*.136,66,118))-parseInt(getComputedStyle($house).getPropertyValue('--safeBottom')||0);
   this.dist=this.hit-this.top;
   this.r=Math.max(23,Math.min(this.width*.173,this.dist*.129,76));

   const style=$stage.style;
   style.setProperty('--lane',this.width+'px');
   style.setProperty('--start',this.top+'px');style.setProperty('--mid',this.cx+'px');
   style.setProperty('--rest',(this.hit+this.r)+'px');style.setProperty('--gate',this.hit+'px');
   style.setProperty('--note',(this.hit-this.r-36)+'px');
   $stage.classList.toggle('vertical',narrow);
 }
 relative(lane,f=1){return this.cx+(lane===2?0:(lane===0?-1:1)*this.width*.236*(.68+.32*f))}
 input(lane,id){
   if(this.paused||this.keys.has(id))return;
   const now=sound.pos();
   this.keys.set(id,lane);
   const waiting=now<this.previewMin-.02;
   const n=waiting?null:this.chart.tap(lane,now,id);
   if(n?.lane!==2)sound.shot(lane?'wood':'drum',n?.held!=null?.97:n?1:.5);
   if(!n)this.pulses.push({t:now,l:lane,g:4});
 }
 release(id){
   if(this.paused||!this.keys.has(id))return;
   this.keys.delete(id);
   this.chart.release(sound.pos(),id);
 }
 judge(n,g,delta){
   const t=sound.pos(),l=n.lane,hit=g<3,gold=l===2;
   const msg=g===-1?'長押し':g===4?'空打ち':R.forms[g];
   const hint=g>0&&g<3?(delta<0?'早い':'遅い'):g===3&&n.end>n.t&&n.judge!=null?'長押し':'';
   if(g!==-1){
     this.combo.textContent=this.chart.combo;
     this.score.textContent=pretty(this.chart.score);
     if(this.chart.combo>0&&this.chart.combo%10===0&&!options.reduced)
       this.combo.animate([{transform:'scale(1.55)'},{transform:'scale(1)'}],{duration:275});
   }
   this.bottom.innerHTML=`<span class="g${g}">${msg}</span>${hint?`<small>${hint}</small>`:''}`;
   this.last=t;
   if(!options.reduced)this.bottom.animate([{scale:'1.22'},{scale:'1'}],{duration:145});
   if(gold){
     const el=this.rack.children[this.chart.mies.indexOf(n)];
     el.className=hit?'bloom':'spent';
     el.title+=hit?' 成功':' 外れ';
   }
   if(hit){
     this.pulses.push({t,l,g});
     if(!options.reduced){
       const x=this.relative(l),y=this.hit;
       for(let i=0;i<(gold?95:10);i++){
         const a=Math.random()*TAU,v=(.58+Math.random())*this.r*(gold?9:3);
         this.stars.push({t,x,y,vx:v*Math.cos(a),vy:v*Math.sin(a)-v*(gold?.87:.45),r:2+Math.random()*(gold?7:3),angle:a,l,gold});
       }
     }
     if(gold){
       sound.shot('mie',1.2);sound.shot('clap',.41,.08);
       this.bannerAt=t;this.callout.hidden=false;this.callout.className='bravo';
       this.callout.innerHTML=`<b>大見得</b><span>${['お見事！','待ってました！','たっぷり！','日本一！'][this.section%4]}</span>`;
     }
   }
 }
 hint(t){
   const beat=this.data.cues[this.section][2];
   const gold=this.chart.mies.find(m=>!m.done&&m.t>=t-.18&&m.t<t+Math.max(1.08,2.5*60/beat));
   let text='';
   if(gold)text='金の扇　左右どちらか一打';
   else if(this.chart.active.size)text='帯の端まで長押し';
   else if(this.i===5){
     const b=t/.6;
     text=b<3?'左の輪で、鼓を打つ':b<7?'右の輪で、ツケを打つ':b<10.75?'左・右、交互に':b<14.8?'帯のついた鼓を長押し':b<19?'次は右を長押し':b<25?'曲に合わせて打とう':b<28?'金の扇はどちらでも':'';
   }else if(t<1.5)text='印が輪に重なったらタップ';
   else if(t-this.data.cues[this.section][0]<1.4&&this.i===4)text=R.titles[this.section]+'　'+beat+' BPM';
   else if(this.notes.slice(this.chart.first,this.chart.first+4).some(n=>!n.done&&n.end>n.t&&n.t-t>.04&&n.t-t<1.26))text='帯は長押し';
   if(this.prompt.textContent!==text)this.prompt.textContent=text;
   this.prompt.classList.toggle('goldText',!!gold);
 }
 loop(){
   if(this.paused)return;
   const raw=sound.pos(),t=Math.max(this.previewMin,raw);
   if(t>=this.data.duration+.28){
     this.chart.advance(t);finish(this.i,this.d,this.chart.report());return;
   }
   const section=this.data.cues.reduce((res,s,i)=>t>=s[0]?i:res,0);
   if(this.section!==section){
     this.section=section;
     const art=this.data.cues[section][1];bg(art);
     if(this.i===4)$('#actName').textContent='千秋楽　'+names[section];
   }
   const countdown=Math.ceil((this.cursor-raw)/this.interval);
   const count=countdown>0?Math.min(countdown,this.starting?4:3):'';
   if(this.go.textContent!==String(count))this.go.textContent=count;
   if(raw>=this.previewMin)this.chart.advance(t);
   this.meter.style.transform='scaleX('+cap(t/this.data.duration,0,1)+')';
   if(t-this.bannerAt>1.2)this.callout.hidden=true;
   this.bottom.style.opacity=cap(1-(t-this.last-.29)*4,0,1)||0;
   this.hint(t);
   this.draw(t,raw);
   this.request=requestAnimationFrame(this.loop);
 }
 draw(t,raw){
   const c=this.c,top=this.top,y=this.hit,cx=this.cx,w=this.width,h=this.h,r=this.r;
   const bpm=this.data.cues[this.section][2];
   const span=([1.86,1.52,1.29][this.d])/options.speed;
   c.clearRect(0,0,this.w,h);
   const half=w*.475,edge=f=>half*(.68+.32*f),at=f=>top+f*this.dist;
   const bot=(h-top)/this.dist;
   const trackColor=grad(c,top,h,['rgba(10,11,17,.10)','rgba(10,11,18,.76)','rgba(10,11,18,.90)','#11121a','#0b0c10']);
   polygon(c,[[cx-edge(0),top],[cx+edge(0),top],[cx+edge(bot),h],[cx-edge(bot),h]],trackColor);
   for(const dir of [-1,1]){
     const x=cx+dir*edge(0),z=cx+dir*edge(bot);
     polygon(c,[[cx,top],[x,top],[z,h],[cx,h]],grad(c,top,h,dir===-1?['#ab211400','#90090024','#d8211135','#871d0c07']:['#0352af00','#005b9929','#0078a235','#134f8107']));
     const g=grad(c,top,h,['#ecbe6304','#f6ce8660','#ffc45f9e','#c480338a']);
     line(c,x,top,z,h,g,2);
     line(c,x+dir*5,top,z+dir*7,h,g,1);
   }
   line(c,cx,top,cx,h,grad(c,top,h,['#eac57800','#f4cd8c57','#eac57852','#f2d09314']));
   const phase=((t-this.data.cues[this.section][0])*bpm/60%1+1)%1;
   const kick=options.reduced?0:Math.pow(1-phase,4);
   for(let j=this.chart.beats.length-1;j>=0;j--){
     const b=this.chart.beats[j];
     const f=1-(b.t-t)/span;if(f>1.09)break;if(f<0)continue;
     const d=edge(f),yy=at(f),g=b.main?'#ffe3a538':'#ffe7be1a';
     line(c,cx-d,yy,cx+d,yy,g,b.main?1.4:1);
     if(b.main)polygon(c,[[cx,yy-4],[cx+4,yy],[cx,yy+4],[cx-4,yy]],'#ecc987a8');
   }
   const ready=this.chart.mies.some(n=>!n.done&&n.t-t<span&&n.t-t>-.21);
   if(ready){
     const size=w*.54;
     const shine=c.createRadialGradient(cx,y,8,cx,y,w*.52);
     shine.addColorStop(0,'#ffcc57a6');shine.addColorStop(1,'#e09f2800');
     c.fillStyle=shine;c.fillRect(cx-size,y-size,size*2,size*2)
   }
   line(c,cx-half-8,y,cx+half+8,y,ready?'#ffeabe':'#ffe0a5ac',2);
   for(const d of [-1,1]){
     const x=cx+d*(half+3);polygon(c,[[x,y-6],[x-6,y],[x,y+6],[x+6,y]],'#ebbe72','#fff3bd')
   }
   // The accelerating wood clacks finish one beat before the mie.
   if(ready){
     const cue=this.chart.mies.find(n=>!n.done&&n.t-t<span&&n.t-t>-.21);
     const remaining=cap((cue.t-t)*bpm/60,0,1);
     if(remaining<1)for(let l=0;l<2;l++){
       circle(c,this.relative(l),y,r*(1.04+.69*remaining),null,'#fff6ac',3.2);
     }
   }
   const pressed=[...this.keys.values()];
   for(let l=0;l<2;l++){
     const x=this.relative(l),active=pressed.includes(l)||Array.from(this.chart.active.values()).some(n=>n.lane===l);
     const col=ready?'#ffda71':l?'#84ecff':'#ff8a69';
     circle(c,x,y,r+3+kick*5,null,col+'6e',1.6);
     circle(c,x,y,r,active?col+'9e':l?'#10334a':'#581c18',col,2.8);
     circle(c,x,y,r*.78,'#10111ac6','#ffedbe8c',1.3);
     for(let k=0;k<16;k++){
       const a=TAU*k/16;
       circle(c,x+r*.9*Math.cos(a),y+r*.9*Math.sin(a),r*.027,col);
     }
     const rad=r*.65;
     c.globalAlpha=active?1:.38;
     c.drawImage(this.sprites[l],x-rad,y-rad,rad*2,rad*2);c.globalAlpha=1;
     const ty=y+r+Math.min((h-y-r)/2,28);
     const fontSize=cap((h-y-r)*.57,13,22);
     c.textBaseline='middle';c.textAlign='center';c.fillStyle=col;c.font='bold '+fontSize+'px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif';
     c.fillText((matchMedia('(pointer:fine)').matches&&!this.narrow?(l?'J   ':'F   '):'')+(l?'ツケ':'鼓'),x,ty);
   }
   const notes=this.notes;
   for(let j=notes.length-1;j>=this.chart.first;j--){
     const n=notes[j];if(n.done||n.t>t+span+.08)continue;
     let f=1-(n.t-t)/span;
     const hold=n.held!==null,tail=1-(n.end-t)/span;
     if(hold)f=1;
     const l=n.lane,x=this.relative(l,f),yy=at(f);
     const minGap=this.dist*30/bpm/span;
     let rad=Math.max(13,Math.min(r*.9,minGap*(this.d===0?1.14:.61)))*(.83+f*.17);
     if(l===2)rad=r*.92;
     c.globalAlpha=cap((f+.085)*8,0,1);
     if(n.end>n.t){
       const tx=this.relative(l,tail),ty=at(tail),g=l?'#23b9e5':'#ef5036';
       c.lineCap='round';line(c,x,yy,tx,ty,hold?'#ffe785':'#fff3daa8',rad*.96);
       line(c,x,yy,tx,ty,g,rad*.81);line(c,x,yy,tx,ty,'#ffffff8c',rad*.18);
       c.lineCap='butt';
       circle(c,tx,ty,rad*.31,'#ffebbb',g,2);
     }
     if(l===2){
       const len=edge(f)*.92,b=rad*.52;
       polygon(c,[[cx-len,yy],[cx-len+11,yy-b],[cx+len-11,yy-b],[cx+len,yy],[cx+len-11,yy+b],[cx-len+11,yy+b]],grad(c,yy-b,yy+b,['#fff8bc','#ffd064','#ba621d']),'#fff3bc',2);
       c.fillStyle='#4d200d';c.font='bold '+cap(rad*.68,13,34)+'px "Hiragino Mincho ProN","Yu Mincho",serif';
       c.fillText('見',cx-len*.64,yy);c.fillText('得',cx+len*.64,yy);
     }
     c.drawImage(this.sprites[l],x-rad,yy-rad,rad*2,rad*2);
     c.globalAlpha=1;
   }
   this.pulses=this.pulses.filter(a=>raw-a.t<.32);
   for(const a of this.pulses){
     const p=cap((raw-a.t)/.32,0,1);
     c.globalAlpha=(1-p)*(a.g===4?.45:.95);
     for(const l of a.l===2?[0,1]:[a.l]){
       circle(c,this.relative(l),y,r*(options.reduced?1:.84+.81*p),p<.18?'#fff4b953':null,a.g===0||a.l===2?'#ffe287':l?'#89efff':'#ff8c69',(1-p)*6);
     }
     c.globalAlpha=1;
   }
   this.stars=this.stars.filter(s=>raw-s.t<(s.gold?1.22:.39));
   for(const s of this.stars){
     const d=Math.max(0,raw-s.t),g=this.h*1.75;
     const px=s.x+s.vx*d,py=s.y+s.vy*d+.5*g*d*d;
     c.globalAlpha=Math.max(0,1-d/(s.gold?1.22:.39));
     if(s.gold&&s.r>5)flower(c,px,py,s.r,s.angle+d*6,s.r>7?'#ffaca5':'#ffd464');
     else circle(c,px,py,s.r*.73,s.gold||s.r>4?'#fff1b8':s.l?'#92edff':'#ff8263');
   }
   c.globalAlpha=1;
 }
}
